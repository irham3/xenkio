'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { ArrowsLeftRight, CodeSimple, FileText, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { CopyButton, ClearButton, EmptyState } from '@/components/shared';
import { cn } from '@/lib/utils';
import {
    decodeBinaryToText,
    encodeTextToBinary,
    SEPARATORS,
    type BinaryConversion,
    type BinarySeparator,
} from '../lib/binary-utils';

type BinaryMode = 'encode' | 'decode';

// Longer output stays out of the DOM so the page keeps responding; Copy still takes all of it.
const PREVIEW_LIMIT = 100_000;

const MODES: { id: BinaryMode; name: string }[] = [
    { id: 'encode', name: 'Text to binary' },
    { id: 'decode', name: 'Binary to text' },
];

export function BinaryConverterTool() {
    const [mode, setMode] = useState<BinaryMode>('encode');
    const [separator, setSeparator] = useState<BinarySeparator>('space');
    const [input, setInput] = useState('');
    const deferredInput = useDeferredValue(input);

    const result = useMemo<BinaryConversion | null>(() => {
        const hasInput = mode === 'encode' ? deferredInput.length > 0 : deferredInput.trim().length > 0;
        if (!hasInput) return null;

        return mode === 'encode' ? encodeTextToBinary(deferredInput, separator) : decodeBinaryToText(deferredInput);
    }, [deferredInput, mode, separator]);

    const inputLength = useMemo(() => Array.from(deferredInput).length, [deferredInput]);
    const isTruncated = (result?.output.length ?? 0) > PREVIEW_LIMIT;

    const handleSwap = () => {
        if (!result?.output || result.error) return;
        setMode(mode === 'encode' ? 'decode' : 'encode');
        setInput(result.output);
    };

    return (
        <div className="w-full">
            <div
                className="flex items-center gap-1 p-1 bg-washi-deep rounded-full mb-6 w-full [&_button]:min-h-11 [&_button]:rounded-full"
                role="group"
                aria-label="Binary converter mode selection"
            >
                {MODES.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        aria-pressed={mode === item.id}
                        onClick={() => setMode(item.id)}
                        className={cn(
                            'flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
                            mode === item.id
                                ? 'bg-solid text-white'
                                : 'text-gray-600 hover:text-gray-700 hover:bg-surface',
                        )}
                    >
                        {item.id === 'encode' ? (
                            <CodeSimple className="w-4 h-4" weight="duotone" />
                        ) : (
                            <FileText className="w-4 h-4" weight="duotone" />
                        )}
                        {item.name}
                    </button>
                ))}
            </div>

            {mode === 'encode' && (
                <div className="flex flex-wrap items-center gap-3 mb-4">
                    <span className="text-sm text-gray-600 font-medium">Byte separator:</span>
                    <div className="flex items-center gap-1">
                        {SEPARATORS.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                aria-pressed={separator === item.id}
                                onClick={() => setSeparator(item.id)}
                                className={cn(
                                    'px-3 py-1 text-xs rounded-lg border font-medium transition-colors duration-150',
                                    separator === item.id
                                        ? 'bg-primary-50 border-primary-300 text-primary-700'
                                        : 'bg-surface border-gray-200 text-gray-600 hover:border-gray-300 hover:text-gray-700',
                                )}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-0">
                    <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-4">
                            <div className="flex items-baseline justify-between">
                                <Label htmlFor="binary-input" className="text-sm font-semibold text-ink">
                                    {mode === 'encode' ? 'Text input' : 'Binary input'}
                                </Label>
                                <span className="text-xs text-gray-400 font-medium tabular-nums">
                                    {inputLength.toLocaleString('en-US')} chars
                                </span>
                            </div>

                            <textarea
                                id="binary-input"
                                spellCheck={false}
                                value={input}
                                onChange={(event) => setInput(event.target.value)}
                                placeholder={
                                    mode === 'encode'
                                        ? 'Type or paste text to convert to binary...'
                                        : 'Paste binary such as 01001000 01100101 01101100 01101100 01101111...'
                                }
                                className="field w-full min-h-50 text-[14px] leading-relaxed resize-none font-mono"
                            />

                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleSwap}
                                    disabled={!result?.output || !!result.error}
                                    className="flex-1 gap-2 cursor-pointer"
                                >
                                    <ArrowsLeftRight className="w-4 h-4" weight="duotone" />
                                    Swap
                                </Button>
                                <ClearButton onClick={() => setInput('')} disabled={!input} className="flex-1" />
                            </div>
                        </div>
                    </div>

                    <div className="p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-75">
                        <div className="flex flex-col h-auto">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-sm font-semibold text-ink">
                                    {mode === 'encode' ? 'Binary output' : 'Decoded text'}
                                </h2>
                            </div>

                            <div className="flex-1 relative group">
                                <div
                                    className={cn(
                                        'w-full min-h-50 p-4 rounded-xl border font-mono text-[13px] leading-relaxed break-all whitespace-pre-wrap transition-colors duration-300',
                                        result?.error
                                            ? 'bg-error-50 border-error-500/30 text-error-600'
                                            : result?.output
                                              ? 'bg-surface border-gray-200 text-gray-700 shadow-sm'
                                              : 'bg-surface/50 border-dashed border-gray-200 text-gray-400',
                                    )}
                                >
                                    {result?.error ? (
                                        <div
                                            role="alert"
                                            className="flex flex-col items-center justify-center h-full gap-3 py-8"
                                        >
                                            <WarningCircle className="w-10 h-10 text-error-600" weight="duotone" />
                                            <p className="font-semibold text-sm">Conversion error</p>
                                            <p className="text-xs opacity-80 text-center max-w-xs">{result.error}</p>
                                        </div>
                                    ) : result?.output ? (
                                        result.output.slice(0, PREVIEW_LIMIT)
                                    ) : (
                                        <EmptyState>
                                            {mode === 'encode'
                                                ? 'Binary output appears here'
                                                : 'Decoded text appears here'}
                                        </EmptyState>
                                    )}
                                </div>

                                {result?.output && !result.error && (
                                    <div className="absolute top-3 right-3">
                                        <CopyButton value={result.output} size="sm" />
                                    </div>
                                )}
                            </div>

                            {result?.output && !result.error && (
                                <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-gray-600">
                                    <span>
                                        Input:{' '}
                                        <strong className="text-gray-700">{inputLength.toLocaleString('en-US')}</strong>{' '}
                                        chars
                                    </span>
                                    <span>
                                        Output:{' '}
                                        <strong className="text-gray-700">
                                            {Array.from(result.output).length.toLocaleString('en-US')}
                                        </strong>{' '}
                                        chars
                                    </span>
                                    <span>
                                        Bytes:{' '}
                                        <strong className="text-gray-700">
                                            {result.byteCount.toLocaleString('en-US')}
                                        </strong>
                                    </span>
                                    {isTruncated && <span>Preview is shortened. Copy includes everything.</span>}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
