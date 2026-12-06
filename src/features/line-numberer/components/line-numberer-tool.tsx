'use client';

import { useState, useCallback } from 'react';
import { Check, Copy, Eraser, ListNumbers, Trash } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
    MAX_START,
    getLineParts,
    transformText,
    type LineNumberAction,
    type LineNumberFormat,
    type TransformResult,
} from '../lib/line-numbers';

interface ActionOption {
    id: LineNumberAction;
    label: string;
    description: string;
    icon: React.ReactNode;
}

interface NumberFormatOption {
    id: LineNumberFormat;
    label: string;
    preview: string;
}

const ACTIONS: ActionOption[] = [
    {
        id: 'add',
        label: 'Add numbers',
        description: 'Prefix every line with the selected list format.',
        icon: <ListNumbers className="w-4 h-4" weight="duotone" />,
    },
    {
        id: 'remove',
        label: 'Remove numbers',
        description: 'Strip prefixes like 1., 1), [1], and lettered, Roman or gutter numbering that runs in sequence.',
        icon: <Eraser className="w-4 h-4" weight="duotone" />,
    },
];

const NUMBER_FORMATS: NumberFormatOption[] = [
    { id: 'decimal-dot', label: 'Decimal dot', preview: '1. Line' },
    { id: 'decimal-paren', label: 'Decimal paren', preview: '1) Line' },
    { id: 'decimal-colon', label: 'Decimal colon', preview: '1: Line' },
    { id: 'bracketed', label: 'Bracketed', preview: '[1] Line' },
    { id: 'pipe', label: 'Pipe', preview: '1 | Line' },
    { id: 'padded-dot', label: 'Padded', preview: '01. Line' },
    { id: 'upper-alpha', label: 'Upper alpha', preview: 'A. Line' },
    { id: 'lower-alpha', label: 'Lower alpha', preview: 'a. Line' },
    { id: 'upper-roman', label: 'Roman', preview: 'I. Line' },
    { id: 'lower-roman', label: 'Lower roman', preview: 'i. Line' },
];

export function LineNumbererTool() {
    const [input, setInput] = useState('');
    const [selectedFormat, setSelectedFormat] = useState<LineNumberFormat>('decimal-dot');
    const [result, setResult] = useState<TransformResult | null>(null);
    const [copied, setCopied] = useState(false);
    const [startAt, setStartAt] = useState('1');
    const [skipBlank, setSkipBlank] = useState(false);

    const output = result?.output ?? '';
    const lineCount = input ? getLineParts(input).lines.length : 0;
    const charCount = input.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ').length;

    const handleTransform = useCallback(
        (action: LineNumberAction) => {
            if (!input) {
                toast.error('Please enter some text first');
                return;
            }

            const nextResult = transformText(input, action, selectedFormat, {
                startAt: Number(startAt),
                skipBlank,
            });
            setResult(nextResult);
            setCopied(false);

            if (action === 'add') {
                toast.success(
                    `Added numbers to ${nextResult.changedLines} ${nextResult.changedLines === 1 ? 'line' : 'lines'}`,
                );
            } else if (nextResult.changedLines > 0) {
                toast.success(
                    `Removed prefixes from ${nextResult.changedLines} ${nextResult.changedLines === 1 ? 'line' : 'lines'}`,
                );
            } else {
                toast.info('No line number prefixes found');
            }
        },
        [input, selectedFormat, startAt, skipBlank],
    );

    const handleCopy = useCallback(async () => {
        if (!output) return;

        try {
            await navigator.clipboard.writeText(output);
            setCopied(true);
            toast.success('Copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    }, [output]);

    const handleClear = useCallback(() => {
        setInput('');
        setResult(null);
        setCopied(false);
    }, []);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-2">
                    <div className="min-w-0 border-b border-gray-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
                        <div className="space-y-3">
                            <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
                                <Label className="text-sm font-semibold text-ink">Input</Label>
                                <Button variant="outline" onClick={handleClear} disabled={!input} className="gap-1.5">
                                    <Trash className="w-3 h-3" weight="duotone" />
                                    Clear
                                </Button>
                            </div>
                            <textarea
                                aria-label="Input text"
                                value={input}
                                onChange={(event) => setInput(event.target.value)}
                                placeholder="Paste text or numbered code"
                                className="field h-64 resize-y text-sm leading-relaxed lg:h-72 font-mono"
                            />
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                                <span>{charCount} characters</span>
                                <span aria-hidden="true" className="h-3 w-px bg-gray-200" />
                                <span>
                                    {lineCount} {lineCount === 1 ? 'line' : 'lines'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="min-w-0 p-4 sm:p-5">
                        <div className="space-y-3">
                            <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
                                <Label className="text-sm font-semibold text-ink">Output</Label>
                                <Button
                                    variant="outline"
                                    onClick={handleCopy}
                                    disabled={!output}
                                    className={cn('gap-1.5', copied && 'text-success-700')}
                                >
                                    {copied ? (
                                        <Check className="w-3 h-3" weight="duotone" />
                                    ) : (
                                        <Copy className="w-3 h-3" weight="duotone" />
                                    )}
                                    {copied ? 'Copied' : 'Copy'}
                                </Button>
                            </div>
                            <textarea
                                aria-label="Output text"
                                value={output}
                                readOnly
                                placeholder="Processed text appears here"
                                className="field h-64 resize-y text-sm leading-relaxed lg:h-72 font-mono bg-washi"
                            />
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                                <span>
                                    Processed:{' '}
                                    <strong className="font-semibold text-ink">{result?.lineCount ?? 0}</strong>{' '}
                                    {(result?.lineCount ?? 0) === 1 ? 'line' : 'lines'}
                                </span>
                                <span aria-hidden="true" className="h-3 w-px bg-gray-200" />
                                <span>
                                    Changed:{' '}
                                    <strong className="font-semibold text-ink">{result?.changedLines ?? 0}</strong>{' '}
                                    {(result?.changedLines ?? 0) === 1 ? 'line' : 'lines'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid gap-6 border-t border-gray-200 p-4 sm:p-5 lg:grid-cols-2">
                    <div>
                        <Label className="text-sm font-semibold text-ink mb-2 block">Add number format</Label>
                        <div className="flex flex-wrap gap-2">
                            {NUMBER_FORMATS.map((format) => {
                                const prefix = format.preview.replace(' Line', '');

                                return (
                                    <button
                                        key={format.id}
                                        type="button"
                                        aria-pressed={selectedFormat === format.id}
                                        onClick={() => setSelectedFormat(format.id)}
                                        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                                    >
                                        <span>{format.label}</span>
                                        <span
                                            className={cn(
                                                'font-mono',
                                                selectedFormat === format.id ? 'text-white/80' : 'text-gray-600',
                                            )}
                                        >
                                            {prefix}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-ink">
                            <label className="inline-flex items-center gap-2">
                                Start at
                                <input
                                    type="number"
                                    min={0}
                                    max={MAX_START}
                                    value={startAt}
                                    onChange={(event) => setStartAt(event.target.value)}
                                    className="field w-28 text-sm"
                                />
                            </label>
                            <label className="flex min-h-11 cursor-pointer select-none items-center gap-2 text-sm text-ink">
                                <input
                                    type="checkbox"
                                    checked={skipBlank}
                                    onChange={(event) => setSkipBlank(event.target.checked)}
                                    className="h-5 w-5 shrink-0 accent-primary"
                                />
                                Skip blank lines
                            </label>
                        </div>
                    </div>

                    <div>
                        <Label className="text-sm font-semibold text-ink mb-2 block">Actions</Label>
                        <div className="flex flex-wrap gap-2">
                            {ACTIONS.map((action) => (
                                <button
                                    key={action.id}
                                    type="button"
                                    onClick={() => handleTransform(action.id)}
                                    disabled={!input}
                                    className={
                                        input && action.id === 'add' ? 'btn-primary text-sm' : 'btn-secondary text-sm'
                                    }
                                >
                                    {action.icon}
                                    <span>{action.label}</span>
                                </button>
                            ))}
                        </div>
                        <p className="text-xs text-gray-600 mt-2">
                            Remove keeps letters and bare numbers unless they run in sequence
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
