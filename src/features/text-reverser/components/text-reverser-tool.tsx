'use client';

import { useState, useCallback, useMemo } from 'react';
import {
    Copy,
    Check,
    Trash,
    TextT,
    ArrowsLeftRight,
    ArrowsDownUp,
    TextAa,
    ListNumbers,
    Play,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { countWords } from '@/features/word-counter/lib/text-stats';
import { applyReversal, type ReversalMode } from '../lib/reverse-text';

interface ModeOption {
    id: ReversalMode;
    label: string;
    description: string;
    icon: React.ReactNode;
}

const MODES: ModeOption[] = [
    {
        id: 'characters',
        label: 'Characters',
        description: 'Reverse entire text',
        icon: <TextT className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'words',
        label: 'Each word',
        description: 'Reverse each word',
        icon: <TextAa weight="bold" className="w-4 h-4" />,
    },
    {
        id: 'word-order',
        label: 'Word order',
        description: 'Reverse word order',
        icon: <ArrowsLeftRight className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'lines',
        label: 'Each line',
        description: 'Reverse each line',
        icon: <ListNumbers weight="bold" className="w-4 h-4" />,
    },
    {
        id: 'line-order',
        label: 'Line order',
        description: 'Reverse line order',
        icon: <ArrowsDownUp className="w-4 h-4" weight="bold" />,
    },
];

export function TextReverserTool() {
    const [input, setInput] = useState('');
    const [mode, setMode] = useState<ReversalMode>('characters');
    const [copied, setCopied] = useState(false);

    // `source` changes only on Reverse; switching mode re-applies it.
    const [source, setSource] = useState('');
    const output = useMemo(() => applyReversal(source, mode), [source, mode]);

    const handleReverse = useCallback(() => {
        if (!input.trim()) {
            toast.error('Please enter some text first');
            return;
        }
        setSource(input);
    }, [input]);

    const charCount = input.length;
    const wordCount = countWords(input);
    const lineCount = input ? input.split('\n').length : 0;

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
        setSource('');
    }, []);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Mode Selector */}
                <div className="border-b border-gray-200 p-4 sm:p-5">
                    <Label className="text-sm font-semibold text-ink mb-3 block">Reversal mode</Label>
                    <div className="flex flex-wrap gap-2">
                        {MODES.map((m) => (
                            <button
                                key={m.id}
                                onClick={() => setMode(m.id)}
                                aria-label={m.label}
                                aria-pressed={mode === m.id}
                                title={m.label}
                                className="inline-flex min-h-11 items-center min-w-11 justify-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                            >
                                {m.icon}
                                <span className="hidden sm:inline">{m.label}</span>
                            </button>
                        ))}
                    </div>
                    <p className="text-xs text-gray-600 mt-2">{MODES.find((m) => m.id === mode)?.description}</p>
                </div>

                {/* Input / Output Panels */}
                <div className="grid lg:grid-cols-2">
                    {/* Input Panel */}
                    <div className="min-w-0 border-b border-gray-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
                        <div className="space-y-3">
                            <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
                                <Label className="text-sm font-semibold text-ink">Input</Label>
                                <Button variant="outline" onClick={handleClear} disabled={!input} className="gap-1.5">
                                    <Trash className="w-3 h-3" weight="bold" />
                                    Clear
                                </Button>
                            </div>
                            <textarea
                                aria-label="Input"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Type or paste your text here..."
                                className="field h-64 resize-y text-sm leading-relaxed lg:h-72"
                            />
                            {/* Stats */}
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                                <span>{charCount} characters</span>
                                <span aria-hidden="true" className="h-3 w-px bg-gray-200" />
                                <span>{wordCount} words</span>
                                <span aria-hidden="true" className="h-3 w-px bg-gray-200" />
                                <span>
                                    {lineCount} {lineCount === 1 ? 'line' : 'lines'}
                                </span>
                            </div>
                            <button
                                onClick={handleReverse}
                                disabled={!input.trim()}
                                className="btn-primary mt-3 w-full text-sm"
                            >
                                <Play className="w-4 h-4" weight="bold" />
                                Reverse
                            </button>
                        </div>
                    </div>

                    {/* Output Panel */}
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
                                        <Check className="w-3 h-3" weight="bold" />
                                    ) : (
                                        <Copy className="w-3 h-3" weight="bold" />
                                    )}
                                    {copied ? 'Copied' : 'Copy'}
                                </Button>
                            </div>
                            <textarea
                                aria-label="Output"
                                value={output}
                                readOnly
                                placeholder="Reversed text will appear here..."
                                className="field h-64 resize-y text-sm leading-relaxed lg:h-72 bg-washi"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
