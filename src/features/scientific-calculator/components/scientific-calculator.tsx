'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { Choices } from '@/components/tools/spread';
import { cn } from '@/lib/utils';
import { CalcError, FUNCTION_NAMES, evaluate, formatNumber } from '../lib/evaluate';
import type { AngleUnit } from '../lib/evaluate';
import { Tape, type HistoryEntry } from './tape';

// ─── Types ───
type CalcMode = 'basic' | 'scientific';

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

const MODES = [
    { value: 'basic', label: 'Basic' },
    { value: 'scientific', label: 'Scientific' },
] as const;

const ANGLES = [
    { value: 'deg', label: 'Degrees' },
    { value: 'rad', label: 'Radians' },
] as const;

// ─── Main Component ───
export function ScientificCalculator() {
    const [display, setDisplay] = useState('0');
    const [expression, setExpression] = useState('');
    const [isResult, setIsResult] = useState(false);
    const [angleUnit, setAngleUnit] = useState<AngleUnit>('deg');
    const [mode, setMode] = useState<CalcMode>('scientific');
    const [history, setHistory] = useState<HistoryEntry[]>([]);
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
                // The mode radios must not swallow the digits typed after picking one.
                if (target.closest('input:not([type="radio"]), textarea, select, [contenteditable="true"]')) return;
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
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_17rem]">
            <div className="min-w-0 space-y-4">
                <div className="flex flex-wrap gap-x-10">
                    <Choices legend="Keypad" name="calc-mode" value={mode} options={MODES} onChange={setMode} />
                    {mode === 'scientific' && (
                        <Choices
                            legend="Angle unit"
                            name="angle-unit"
                            value={angleUnit}
                            options={ANGLES}
                            onChange={setAngleUnit}
                        />
                    )}
                </div>

                {/* The screen */}
                <div className="theme-fixed rounded-lg bg-[#dbe6cf] px-5 pt-4 pb-3 font-mono text-[#0a1a2a] shadow-[inset_0_3px_8px_rgb(10_26_42/0.25)]">
                    <div className="flex min-h-6 justify-between gap-3">
                        <span className="shrink-0">{memory !== null && `M = ${formatNumber(memory)}`}</span>
                        {error ? (
                            <span role="alert" className="text-right font-semibold text-[#8c1d18]">
                                {error}
                            </span>
                        ) : (
                            <span className="truncate text-right">{expression && `${expression} =`}</span>
                        )}
                    </div>
                    <div
                        ref={displayRef}
                        aria-live="polite"
                        className={cn(
                            'scrollbar-none overflow-x-auto text-right font-semibold whitespace-nowrap',
                            display.length > 14 ? 'text-2xl' : display.length > 10 ? 'text-4xl' : 'text-5xl',
                            error && 'text-[#8c1d18]',
                        )}
                    >
                        {display}
                    </div>
                    <button
                        type="button"
                        onClick={() => handleCopy(display, 'display')}
                        aria-label="Copy result"
                        className="link-action font-sans"
                    >
                        {copiedField === 'display' ? 'Copied' : 'Copy'}
                    </button>
                </div>

                <div className={cn('grid gap-4', mode === 'scientific' ? 'xl:grid-cols-[5fr_4fr]' : 'max-w-md')}>
                    {mode === 'scientific' && (
                        <div className="grid grid-cols-5 content-between gap-1.5">
                            {SCIENTIFIC_BUTTONS.flat().map((btn) => (
                                <CalcBtn key={btn.label} btn={btn} onAction={handleAction} />
                            ))}
                        </div>
                    )}
                    <div className="grid grid-cols-4 gap-1.5">
                        {BASIC_BUTTONS.flat().map((btn) => (
                            <CalcBtn key={btn.label} btn={btn} onAction={handleAction} />
                        ))}
                    </div>
                </div>
            </div>

            <Tape
                history={history}
                copiedField={copiedField}
                onPick={onHistoryClick}
                onCopy={handleCopy}
                onClear={() => setHistory([])}
            />
        </div>
    );
}

// ─── Button Component ───
const KEY_STYLES = {
    default: 'bg-surface text-ink text-xl',
    op: 'bg-washi-deep text-ink text-xl font-semibold',
    func: 'bg-washi-deep text-ink',
    equal: 'bg-solid hover:bg-solid-hover! text-white text-xl font-semibold',
    clear: 'bg-washi-deep text-ink text-xl',
    danger: 'bg-surface text-error-600 text-xl font-semibold',
};

function CalcBtn({ btn, onAction }: { btn: CalcButton; onAction: (action: string) => void }) {
    return (
        <button
            type="button"
            // Mouse clicks keep focus off the key, so Enter still means "=".
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onAction(btn.action)}
            className={cn(
                'flex min-h-12 items-center justify-center rounded-lg border border-b-[3px] border-gray-300 font-medium select-none hover:bg-gray-100 active:translate-y-px active:border-b',
                KEY_STYLES[btn.variant ?? 'default'],
            )}
        >
            {btn.label}
        </button>
    );
}
