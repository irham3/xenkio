'use client';

import { useState, useCallback } from 'react';
import { Copy, Check, Trash, ArrowsDownUp, ArrowDown, ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { applySwap, type SwapMode } from '../lib/swap';

interface ModeOption {
    id: SwapMode;
    label: string;
    icon: React.ReactNode;
}

const MODES: ModeOption[] = [
    {
        id: 'space-to-newline',
        label: 'Space → Newline',
        icon: <ArrowDown className="w-4 h-4" weight="duotone" />,
    },
    {
        id: 'newline-to-space',
        label: 'Newline → Space',
        icon: <ArrowRight className="w-4 h-4" weight="duotone" />,
    },
];

export function LinebreakSwapTool() {
    const [input, setInput] = useState('');
    const [mode, setMode] = useState<SwapMode>('space-to-newline');
    const [copied, setCopied] = useState(false);
    const [output, setOutput] = useState('');

    const handleSwap = useCallback(() => {
        if (!input.trim()) {
            toast.error('Please enter some text first');
            return;
        }
        setOutput(applySwap(input, mode));
    }, [input, mode]);

    const charCount = input.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ').length;
    const wordCount = input.trim() ? input.trim().split(/\s+/).length : 0;
    const lineCount = input ? input.replace(/\n$/, '').split('\n').length : 0;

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
        setOutput('');
    }, []);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Mode Selector */}
                <div className="border-b border-gray-200 p-4 sm:p-5">
                    <Label className="text-sm font-semibold text-ink mb-3 block">Conversion mode</Label>
                    <div className="flex flex-wrap gap-2">
                        {MODES.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                aria-pressed={mode === m.id}
                                onClick={() => setMode(m.id)}
                                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                            >
                                {m.icon}
                                <span>{m.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Input / Output Panels */}
                <div className="grid lg:grid-cols-2">
                    {/* Input Panel */}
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
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Type or paste text"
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
                                onClick={handleSwap}
                                disabled={!input.trim()}
                                className="btn-primary mt-3 w-full text-sm"
                            >
                                <ArrowsDownUp className="w-4 h-4" weight="duotone" />
                                Swap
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
                                        <Check className="w-3 h-3" weight="duotone" />
                                    ) : (
                                        <Copy className="w-3 h-3" weight="duotone" />
                                    )}
                                    {copied ? 'Copied' : 'Copy'}
                                </Button>
                            </div>
                            <textarea
                                aria-label="Converted output"
                                value={output}
                                readOnly
                                placeholder="Converted text appears here"
                                className="field h-64 resize-y text-sm leading-relaxed lg:h-72 bg-washi"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
