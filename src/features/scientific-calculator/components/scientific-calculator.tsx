'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Copy, Check, ClockCounterClockwise, Trash, X } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared';
import { CalcError, FUNCTION_NAMES, evaluate, formatNumber } from '../lib/evaluate';
import type { AngleUnit } from '../lib/evaluate';

// ─── Types ───
type CalcMode = 'basic' | 'scientific';

interface HistoryEntry {
    id: number;
    expression: string;
    result: string;
}

// ─── Constants ───
const MAX_HISTORY = 20;
const PLAIN_NUMBER = /^-?(\d+\.?\d*|\.\d+)(E[+-]?\d+)?$/;
// What one backspace removes: a whole function name, "Ans", "mod" or a single character.
const LAST_TOKEN = new RegExp(`((${FUNCTION_NAMES.join('|')})\\(|Ans|mod|[\\s\\S])$`);
// Input that extends a result instead of starting a new calculation.
const CONTINUES_RESULT = ['+', '-', '*', '/', '^', '%', '!', 'mod', 'E', ')'];

/** True when the whole expression already reads "-( … )". */
function isNegatedGroup(expression: string): boolean {
    if (!expression.startsWith('-(') || !expression.endsWith(')')) return false;
    let depth = 0;
    for (let i = 1; i < expression.length - 1; i++) {
        if (expression[i] === '(') depth++;
        else if (expression[i] === ')' && --depth === 0) return false;
    }
    return true;
}

// ─── Button Layout ───
interface CalcButton {
    label: string;
    action: string;
    variant?: 'default' | 'op' | 'func' | 'equal' | 'clear' | 'danger';
}

const BASIC_BUTTONS: CalcButton[][] = [
    [
        { label: 'C', action: 'clear', variant: 'danger' },
        { label: '⌫', action: 'backspace', variant: 'clear' },
        { label: '%', action: 'input:%', variant: 'op' },
        { label: '÷', action: 'input:/', variant: 'op' },
    ],
    [
        { label: '7', action: 'input:7' },
        { label: '8', action: 'input:8' },
        { label: '9', action: 'input:9' },
        { label: '×', action: 'input:*', variant: 'op' },
    ],
    [
        { label: '4', action: 'input:4' },
        { label: '5', action: 'input:5' },
        { label: '6', action: 'input:6' },
        { label: '−', action: 'input:-', variant: 'op' },
    ],
    [
        { label: '1', action: 'input:1' },
        { label: '2', action: 'input:2' },
        { label: '3', action: 'input:3' },
        { label: '+', action: 'input:+', variant: 'op' },
    ],
    [
        { label: '±', action: 'negate' },
        { label: '0', action: 'input:0' },
        { label: '.', action: 'input:.' },
        { label: '=', action: 'evaluate', variant: 'equal' },
    ],
];

const SCIENTIFIC_BUTTONS: CalcButton[][] = [
    [
        { label: 'sin', action: 'func:sin', variant: 'func' },
        { label: 'cos', action: 'func:cos', variant: 'func' },
        { label: 'tan', action: 'func:tan', variant: 'func' },
        { label: 'π', action: 'input:π', variant: 'func' },
        { label: 'e', action: 'input:e', variant: 'func' },
    ],
    [
        { label: 'sin⁻¹', action: 'func:asin', variant: 'func' },
        { label: 'cos⁻¹', action: 'func:acos', variant: 'func' },
        { label: 'tan⁻¹', action: 'func:atan', variant: 'func' },
        { label: '(', action: 'input:(', variant: 'func' },
        { label: ')', action: 'input:)', variant: 'func' },
    ],
    [
        { label: 'log', action: 'func:log', variant: 'func' },
        { label: 'ln', action: 'func:ln', variant: 'func' },
        { label: '√', action: 'func:sqrt', variant: 'func' },
        { label: 'x²', action: 'postfix:^2', variant: 'func' },
        { label: 'xⁿ', action: 'input:^', variant: 'func' },
    ],
    [
        { label: 'sinh', action: 'func:sinh', variant: 'func' },
        { label: 'cosh', action: 'func:cosh', variant: 'func' },
        { label: 'tanh', action: 'func:tanh', variant: 'func' },
        { label: 'n!', action: 'postfix:!', variant: 'func' },
        { label: '|x|', action: 'func:abs', variant: 'func' },
    ],
    [
        { label: 'exp', action: 'func:exp', variant: 'func' },
        { label: '∛', action: 'func:cbrt', variant: 'func' },
        { label: '1/x', action: 'reciprocal', variant: 'func' },
        { label: 'x³', action: 'postfix:^3', variant: 'func' },
        { label: '10ⁿ', action: 'tenpower', variant: 'func' },
    ],
    [
        { label: 'log₂', action: 'func:log2', variant: 'func' },
        { label: 'mod', action: 'input:mod', variant: 'func' },
        { label: 'EE', action: 'input:E', variant: 'func' },
        { label: 'floor', action: 'func:floor', variant: 'func' },
        { label: 'ceil', action: 'func:ceil', variant: 'func' },
    ],
    [
        { label: 'MC', action: 'memory:clear', variant: 'func' },
        { label: 'MR', action: 'memory:recall', variant: 'func' },
        { label: 'M+', action: 'memory:add', variant: 'func' },
        { label: 'M−', action: 'memory:subtract', variant: 'func' },
        { label: 'Ans', action: 'input:Ans', variant: 'func' },
    ],
];

// ─── Main Component ───
export function ScientificCalculator() {
    const [display, setDisplay] = useState('0');
    const [expression, setExpression] = useState('');
    const [isResult, setIsResult] = useState(false);
    const [angleUnit, setAngleUnit] = useState<AngleUnit>('deg');
    const [mode, setMode] = useState<CalcMode>('scientific');
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [showHistory, setShowHistory] = useState(false);
    const [copiedField, setCopiedField] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [answer, setAnswer] = useState(0);
    const [memory, setMemory] = useState<number | null>(null);
    const nextId = useRef(0);
    const displayRef = useRef<HTMLDivElement>(null);

    // Auto-scroll display
    useEffect(() => {
        if (displayRef.current) {
            displayRef.current.scrollLeft = displayRef.current.scrollWidth;
        }
    }, [display]);

    const handleCopy = useCallback((text: string, field: string) => {
        navigator.clipboard.writeText(text).then(
            () => {
                setCopiedField(field);
                setTimeout(() => setCopiedField(null), 1500);
            },
            () => toast.error('Could not copy to the clipboard'),
        );
    }, []);

    /** Evaluates `source`; on failure keeps it on screen so it can be corrected. */
    const run = useCallback(
        (source: string): number | null => {
            try {
                const value = evaluate(source, angleUnit, answer);
                const result = formatNumber(value);
                const entry: HistoryEntry = { id: nextId.current++, expression: source, result };
                setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY));
                setExpression(source);
                setDisplay(result);
                setAnswer(value);
                setIsResult(true);
                setError(null);
                return value;
            } catch (err) {
                setDisplay(source);
                setIsResult(false);
                setError(err instanceof CalcError ? err.message : 'Syntax error');
                return null;
            }
        },
        [angleUnit, answer],
    );

    const handleAction = useCallback(
        (action: string) => {
            const [type, arg = ''] = action.split(':');
            const isEmpty = display === '0' && !isResult;
            const isNumberOnScreen = !isEmpty && PLAIN_NUMBER.test(display);
            const edit = (next: string) => {
                setDisplay(next);
                setIsResult(false);
                setError(null);
            };
            const insert = (text: string) => {
                const continues = CONTINUES_RESULT.includes(text);
                let base = (isResult || isEmpty) && !continues ? '' : display;
                // A negative result must stay one value: (-5)^2, not -5^2.
                if (isResult && base.startsWith('-') && (text === '^' || text === '!')) base = `(${base})`;
                edit(base === '' && text === '.' ? '0.' : base + text);
            };

            if (type === 'clear') {
                edit('0');
                setExpression('');
            } else if (type === 'backspace') {
                edit(display.replace(LAST_TOKEN, '') || '0');
            } else if (type === 'evaluate') {
                run(display);
            } else if (type === 'input') {
                insert(arg);
            } else if (type === 'negate') {
                if (isEmpty) return;
                if (PLAIN_NUMBER.test(display)) {
                    setDisplay(display.startsWith('-') ? display.slice(1) : `-${display}`);
                } else {
                    setDisplay(isNegatedGroup(display) ? display.slice(2, -1) : `-(${display})`);
                }
                setError(null);
            } else if (type === 'func') {
                if (isNumberOnScreen) run(`${arg}(${display})`);
                else insert(`${arg}(`);
            } else if (type === 'postfix') {
                if (isNumberOnScreen) {
                    run((display.startsWith('-') ? `(${display})` : display) + arg);
                } else if (!isEmpty) {
                    edit(display + arg);
                }
            } else if (type === 'reciprocal') {
                run(`1/(${display})`);
            } else if (type === 'tenpower') {
                if (isNumberOnScreen) run(`10^(${display})`);
                else insert('10^(');
            } else if (type === 'memory') {
                if (arg === 'clear') {
                    setMemory(null);
                } else if (arg === 'recall') {
                    if (memory === null) return;
                    const stored = formatNumber(memory);
                    const value = memory < 0 ? `(${stored})` : stored;
                    const joins = !isResult && !isEmpty && /[\d.πes)]$/.test(display);
                    edit(isResult || isEmpty ? value : display + (joins ? '*' : '') + value);
                } else {
                    const value = run(display);
                    if (value === null) return;
                    setMemory((memory ?? 0) + (arg === 'add' ? value : -value));
                }
            }
        },
        [display, isResult, memory, run],
    );

    // Keyboard support
    useEffect(() => {
        const actions: Record<string, string> = {
            Enter: 'evaluate',
            '=': 'evaluate',
            Escape: 'clear',
            c: 'clear',
            C: 'clear',
            Backspace: 'backspace',
            Delete: 'backspace',
            e: 'input:e',
            E: 'input:E',
            p: 'input:π',
        };
        for (const char of '0123456789.+-*/^%!()') actions[char] = `input:${char}`;

        const handleKey = (event: KeyboardEvent) => {
            const action = actions[event.key];
            if (!action || event.ctrlKey || event.metaKey || event.altKey) return;
            const target = event.target;
            if (target instanceof Element) {
                if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
                // Enter on a focused control must activate that control.
                if (event.key === 'Enter' && target.closest('button, a, [role="button"]')) return;
            }
            event.preventDefault();
            handleAction(action);
        };

        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [handleAction]);

    const onHistoryClick = useCallback((entry: HistoryEntry) => {
        setDisplay(entry.result);
        setExpression(entry.expression);
        setIsResult(true);
        setError(null);
    }, []);

    return (
        <div className="w-full max-w-4xl mx-auto">
            <div className="flex items-start justify-center gap-5">
                {/* Calculator Body */}
                <div className="w-full max-w-xl space-y-3">
                    <div className="panel overflow-hidden">
                        {/* Mode & Angle Toggle */}
                        <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100 bg-gray-50/80">
                            <div className="flex items-center gap-1.5">
                                {(['basic', 'scientific'] as CalcMode[]).map((m) => (
                                    <button
                                        key={m}
                                        onClick={() => setMode(m)}
                                        className={cn(
                                            'px-3 py-1.5 text-xs font-medium rounded-lg transition-colors',
                                            mode === m ? 'bg-solid text-white' : 'text-gray-400 hover:text-gray-600',
                                        )}
                                    >
                                        {m === 'basic' ? 'Basic' : 'Scientific'}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center gap-2">
                                {mode === 'scientific' && (
                                    <div className="flex items-center gap-1.5">
                                        {(['deg', 'rad'] as AngleUnit[]).map((u) => (
                                            <button
                                                key={u}
                                                onClick={() => setAngleUnit(u)}
                                                className={cn(
                                                    'px-2.5 py-1 text-xs font-semibold rounded-md transition-colors',
                                                    angleUnit === u
                                                        ? 'bg-primary-50 text-primary-700 border border-primary-200'
                                                        : 'text-gray-400 hover:text-gray-600',
                                                )}
                                            >
                                                {u}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {/* History Toggle | always visible */}
                                <button
                                    onClick={() => setShowHistory(!showHistory)}
                                    className={cn(
                                        'relative p-1.5 rounded-lg transition-colors',
                                        showHistory
                                            ? 'bg-primary-50 text-primary-600'
                                            : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100',
                                    )}
                                    title="Toggle history"
                                    aria-label="Toggle history"
                                >
                                    <ClockCounterClockwise className="w-4 h-4" weight="duotone" />
                                    {history.length > 0 && (
                                        <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 bg-solid text-white text-xs font-semibold rounded-full flex items-center justify-center">
                                            {history.length > 9 ? '9+' : history.length}
                                        </span>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Display */}
                        <div className="px-5 pt-5 pb-4">
                            <div className="flex justify-between gap-3 text-sm mb-1 font-mono min-h-5">
                                <span className="text-gray-600 shrink-0">
                                    {memory !== null && `M = ${formatNumber(memory)}`}
                                </span>
                                {error ? (
                                    <span role="alert" className="text-right text-error-600">
                                        {error}
                                    </span>
                                ) : (
                                    <span className="text-right text-gray-400 truncate">
                                        {expression && `${expression} =`}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-end justify-between gap-3">
                                <div
                                    ref={displayRef}
                                    aria-live="polite"
                                    className={cn(
                                        'flex-1 min-w-0 text-right font-semibold tracking-tight overflow-x-auto whitespace-nowrap scrollbar-none font-mono',
                                        display.length > 14
                                            ? 'text-2xl'
                                            : display.length > 10
                                              ? 'text-3xl'
                                              : 'text-4xl',
                                        error ? 'text-error-600' : 'text-ink',
                                    )}
                                >
                                    {display}
                                </div>
                                <button
                                    onClick={() => handleCopy(display, 'display')}
                                    className={cn(
                                        'p-1.5 rounded-lg transition-colors shrink-0 mb-1',
                                        copiedField === 'display'
                                            ? 'text-success-600 bg-success-50'
                                            : 'text-gray-300 hover:text-gray-600 hover:bg-gray-50',
                                    )}
                                    title="Copy result"
                                    aria-label="Copy result"
                                >
                                    {copiedField === 'display' ? (
                                        <Check className="w-4 h-4" weight="duotone" />
                                    ) : (
                                        <Copy className="w-4 h-4" weight="duotone" />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Scientific Buttons */}
                        {mode === 'scientific' && (
                            <div className="px-3 pb-2 space-y-1.5">
                                {SCIENTIFIC_BUTTONS.map((row, ri) => (
                                    <div key={ri} className="grid grid-cols-5 gap-1.5">
                                        {row.map((btn) => (
                                            <CalcBtn key={btn.label} btn={btn} onAction={handleAction} />
                                        ))}
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Divider */}
                        <div className="mx-3 border-t border-gray-100" />

                        {/* Basic Buttons */}
                        <div className="p-3 space-y-1.5">
                            {BASIC_BUTTONS.map((row, ri) => (
                                <div key={ri} className="grid grid-cols-4 gap-1.5">
                                    {row.map((btn) => (
                                        <CalcBtn key={btn.label} btn={btn} onAction={handleAction} />
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* History Sidebar | Desktop */}
                <div
                    className={cn(
                        'hidden lg:block transition-colors duration-300 ease-in-out overflow-hidden shrink-0',
                        showHistory ? 'w-72 opacity-100' : 'w-0 opacity-0',
                    )}
                >
                    <div className="w-72 sticky top-24 max-h-[calc(100vh-8rem)]">
                        <HistorySidebar
                            history={history}
                            copiedField={copiedField}
                            onHistoryClick={onHistoryClick}
                            onCopy={handleCopy}
                            onClear={() => setHistory([])}
                            onClose={() => setShowHistory(false)}
                        />
                    </div>
                </div>
            </div>

            {/* History Sidebar | Mobile overlay */}
            {showHistory && (
                <div className="lg:hidden fixed inset-0 z-50">
                    <div className="absolute inset-0 bg-black/20" onClick={() => setShowHistory(false)} />
                    <div className="absolute right-0 top-0 bottom-0 w-80 max-w-[85vw] bg-surface animate-in slide-in-from-right duration-200">
                        <HistorySidebar
                            history={history}
                            copiedField={copiedField}
                            onHistoryClick={(entry) => {
                                onHistoryClick(entry);
                                setShowHistory(false);
                            }}
                            onCopy={handleCopy}
                            onClear={() => setHistory([])}
                            onClose={() => setShowHistory(false)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Button Component ───
function CalcBtn({ btn, onAction }: { btn: CalcButton; onAction: (action: string) => void }) {
    const baseStyles = 'flex items-center justify-center rounded-xl font-medium transition-colors select-none';

    const variantStyles = {
        default: 'bg-gray-50 hover:bg-gray-100 text-ink text-lg h-14',
        op: 'bg-primary-50 hover:bg-primary-100 text-primary-700 text-lg font-semibold h-14',
        func: 'bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-semibold h-11',
        equal: 'bg-solid hover:bg-solid-hover text-white text-lg font-semibold h-14 shadow-sm',
        clear: 'bg-gray-100 hover:bg-gray-200 text-gray-600 text-lg h-14',
        danger: 'bg-error-50 hover:bg-error-500/20 text-error-600 text-sm font-semibold h-14',
    };

    return (
        <button
            // Mouse clicks keep focus off the key, so Enter still means "=".
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onAction(btn.action)}
            className={cn(baseStyles, variantStyles[btn.variant || 'default'])}
        >
            {btn.label}
        </button>
    );
}

// ─── History Sidebar ───
function HistorySidebar({
    history,
    copiedField,
    onHistoryClick,
    onCopy,
    onClear,
    onClose,
}: {
    history: HistoryEntry[];
    copiedField: string | null;
    onHistoryClick: (entry: HistoryEntry) => void;
    onCopy: (text: string, field: string) => void;
    onClear: () => void;
    onClose: () => void;
}) {
    return (
        <div className="h-full flex flex-col bg-surface rounded-2xl lg:border lg:border-gray-200 lg:shadow-sm overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/80 shrink-0">
                <div className="flex items-center gap-2">
                    <ClockCounterClockwise className="w-4 h-4 text-gray-600" weight="duotone" />
                    <span className="text-sm font-semibold text-ink">History</span>
                    {history.length > 0 && (
                        <span className="text-xs text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded-full">
                            {history.length}
                        </span>
                    )}
                </div>
                <button
                    onClick={onClose}
                    aria-label="Close history"
                    className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                >
                    <X className="w-4 h-4" weight="duotone" />
                </button>
            </div>

            {/* Entries */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                {history.length === 0 ? (
                    <EmptyState>No calculations yet</EmptyState>
                ) : (
                    history.map((entry) => (
                        <div
                            key={entry.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => onHistoryClick(entry)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') onHistoryClick(entry);
                            }}
                            className="flex items-center justify-between p-2.5 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors text-left group cursor-pointer"
                        >
                            <div className="min-w-0 flex-1">
                                <p className="text-xs text-gray-400 truncate font-mono">{entry.expression}</p>
                                <p className="text-sm font-semibold text-ink font-mono">= {entry.result}</p>
                            </div>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onCopy(entry.result, 'h-' + entry.id);
                                }}
                                aria-label={`Copy ${entry.result}`}
                                className={cn(
                                    'p-1 rounded-md transition-colors shrink-0 ml-1.5',
                                    copiedField === 'h-' + entry.id
                                        ? 'text-success-600 bg-success-50'
                                        : 'text-gray-300 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-gray-600',
                                )}
                            >
                                {copiedField === 'h-' + entry.id ? (
                                    <Check className="w-3 h-3" weight="duotone" />
                                ) : (
                                    <Copy className="w-3 h-3" weight="duotone" />
                                )}
                            </button>
                        </div>
                    ))
                )}
            </div>

            {/* Footer */}
            {history.length > 0 && (
                <div className="px-3 py-2.5 border-t border-gray-100 shrink-0">
                    <button
                        onClick={onClear}
                        className="w-full flex items-center justify-center gap-1.5 p-2 text-xs font-medium text-gray-400 hover:text-error-600 hover:bg-error-50 rounded-lg transition-colors"
                    >
                        <Trash className="w-3 h-3" weight="duotone" />
                        Clear history
                    </button>
                </div>
            )}
        </div>
    );
}
