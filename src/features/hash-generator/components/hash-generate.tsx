'use client';

import { useState } from 'react';
import { useHashGenerator } from '../hooks/use-hash-generator';
import { HASH_ALGORITHMS, LIMITS } from '../constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Copy, Check, CaretDown, ShieldSlash, Hash, ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared';
import { toast } from 'sonner';

export function HashGenerate() {
    const { options, result, isGenerating, updateOption, generate, reset } = useHashGenerator();
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        if (!result?.hash) return;
        try {
            await navigator.clipboard.writeText(result.hash);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    const handleReset = () => {
        reset();
        setCopied(false);
    };

    return (
        <div className="panel overflow-hidden">
            <div className="grid lg:grid-cols-5 gap-0">
                {/* LEFT PANEL: Inputs & Options */}
                <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                    <div className="space-y-5">
                        {/* Text Input */}
                        <div className="space-y-2">
                            <div className="flex items-baseline justify-between">
                                <Label htmlFor="input-text" className="text-sm font-semibold text-ink">
                                    Input text
                                </Label>
                                <span className="text-xs text-gray-400 font-medium tabular-nums">
                                    {options.text.length} chars
                                </span>
                            </div>
                            <textarea
                                id="input-text"
                                value={options.text}
                                onChange={(e) => updateOption('text', e.target.value)}
                                placeholder="Type something to hash..."
                                className="field w-full min-h-30 text-[14px] leading-relaxed resize-none"
                            />
                        </div>

                        {/* Algorithm Select Dropdown */}
                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-ink">Algorithm</Label>
                            <div className="relative">
                                <select
                                    value={options.algorithm}
                                    onChange={(e) => {
                                        const algorithm = HASH_ALGORITHMS.find((a) => a.id === e.target.value);
                                        if (algorithm) updateOption('algorithm', algorithm.id);
                                    }}
                                    className="field w-full appearance-none text-sm pr-10 cursor-pointer"
                                >
                                    {HASH_ALGORITHMS.map((algo) => (
                                        <option key={algo.id} value={algo.id}>
                                            {algo.name} {algo.isAsync ? '(slow)' : ''}
                                        </option>
                                    ))}
                                </select>
                                <CaretDown
                                    className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600 pointer-events-none"
                                    weight="duotone"
                                />
                            </div>
                        </div>

                        {/* Dynamic Options based on Algorithm */}
                        <div className="pt-4 border-t border-gray-100 space-y-4">
                            {/* BCRYPT OPTIONS */}
                            {options.algorithm === 'BCRYPT' && (
                                <div className="space-y-3 animate-in slide-in-from-top-2 fade-in duration-300">
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <Label className="text-sm font-medium text-gray-700">Cost factor</Label>
                                            <span className="text-xs font-mono font-medium text-primary-700 bg-primary-50 px-2 py-0.5 rounded border border-primary-100">
                                                {options.cost ?? 10}
                                            </span>
                                        </div>
                                        <input
                                            type="range"
                                            min="4"
                                            max={LIMITS.bcryptCost[1]}
                                            step="1"
                                            value={options.cost ?? 10}
                                            onChange={(e) => updateOption('cost', parseInt(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                                        />
                                        <div className="flex justify-between mt-1 text-[12px] text-gray-400">
                                            <span>4 (fast)</span>
                                            <span
                                                className={
                                                    (options.cost ?? 10) > 12 ? 'text-amber-700 font-medium' : ''
                                                }
                                            >
                                                {options.cost && options.cost > 14 ? 'Very slow' : '12 (standard)'}
                                            </span>
                                            <span>{LIMITS.bcryptCost[1]} (max)</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ARGON2 OPTIONS */}
                            {options.algorithm === 'ARGON2' && (
                                <div className="grid grid-cols-2 gap-3 animate-in slide-in-from-top-2 fade-in duration-300">
                                    <div className="space-y-1">
                                        <Label className="text-[12px] font-medium text-gray-600">Memory (KB)</Label>
                                        <Input
                                            type="number"
                                            value={Number.isFinite(options.memory) ? options.memory : ''}
                                            onChange={(e) => updateOption('memory', parseInt(e.target.value, 10))}
                                            className="h-9 bg-gray-50 focus:bg-surface"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-[12px] font-medium text-gray-600">Iterations</Label>
                                        <Input
                                            type="number"
                                            value={Number.isFinite(options.iterations) ? options.iterations : ''}
                                            onChange={(e) => updateOption('iterations', parseInt(e.target.value, 10))}
                                            className="h-9 bg-gray-50 focus:bg-surface"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* SALT INPUT (Hidden for Bcrypt) */}
                            {options.algorithm !== 'BCRYPT' && (
                                <div className="space-y-2 animate-in slide-in-from-top-2 fade-in duration-300">
                                    <Label
                                        htmlFor="salt"
                                        className="text-sm font-medium text-gray-700 flex items-center gap-2"
                                    >
                                        Salt <span className="text-gray-400 font-normal text-xs">(optional)</span>
                                    </Label>
                                    <Input
                                        id="salt"
                                        value={options.salt}
                                        onChange={(e) => updateOption('salt', e.target.value)}
                                        placeholder={
                                            options.algorithm === 'ARGON2'
                                                ? 'At least 8 bytes, random if empty...'
                                                : 'Added before the text...'
                                        }
                                        className="bg-gray-50 focus:bg-surface"
                                    />
                                </div>
                            )}
                        </div>

                        <div className="pt-2 flex gap-2">
                            <Button
                                onClick={generate}
                                disabled={isGenerating || !options.text}
                                className="flex-1 bg-solid hover:bg-solid-hover text-white shadow-sm transition-colors"
                            >
                                {isGenerating ? (
                                    <>
                                        <Hash className="w-4 h-4 mr-2 animate-pulse" weight="duotone" />
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <Hash className="w-4 h-4 mr-2" weight="duotone" />
                                        Generate hash
                                    </>
                                )}
                            </Button>
                            <Button
                                onClick={handleReset}
                                variant="outline"
                                className="px-3 border-gray-200 hover:bg-gray-100"
                                title="Reset"
                            >
                                <ArrowCounterClockwise className="w-4 h-4" weight="duotone" />
                            </Button>
                        </div>
                    </div>
                </div>

                {/* RIGHT PANEL: Output & Results */}
                <div className="lg:col-span-3 p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-75 border-l border-gray-100">
                    <div className="flex flex-col h-auto">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-semibold text-ink">Generated hash</h3>
                            {result?.executionTime !== undefined && !result.error && (
                                <span className="flex items-center gap-1.5 text-[12px] font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
                                    {result.executionTime.toFixed(1)}ms
                                </span>
                            )}
                        </div>

                        <div className="flex-1 relative group">
                            <div
                                className={cn(
                                    'w-full min-h-30 p-5 rounded-xl border font-mono text-[13px] leading-relaxed break-all transition-colors duration-300',
                                    isGenerating
                                        ? 'bg-surface border-primary-200 text-gray-400'
                                        : result?.error
                                          ? 'bg-error-50 border-red-200 text-error-600'
                                          : result?.hash
                                            ? 'bg-surface border-gray-200 text-gray-700 shadow-sm'
                                            : 'bg-surface/50 border-dashed border-gray-200 text-gray-400',
                                )}
                            >
                                {isGenerating ? (
                                    <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-400">
                                        <span className="relative flex h-3 w-3">
                                            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary-500"></span>
                                        </span>
                                        <span className="text-xs font-medium">Computing hash...</span>
                                    </div>
                                ) : result?.error ? (
                                    <div className="flex flex-col items-center justify-center h-full gap-2">
                                        <ShieldSlash className="w-8 h-8 text-error-600 mb-2" />
                                        <p className="font-semibold">Generation failed</p>
                                        <p className="text-xs opacity-80">{result.error}</p>
                                    </div>
                                ) : result?.hash ? (
                                    result.hash
                                ) : (
                                    <EmptyState>The hash appears here</EmptyState>
                                )}
                            </div>

                            {/* Copy Button */}
                            {result?.hash && !result.error && (
                                <div className="absolute top-3 right-3">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={handleCopy}
                                        className={cn(
                                            'h-8 gap-1.5 text-xs font-medium border-gray-200 bg-surface hover:bg-primary-50 hover:border-primary-200 hover:text-primary-700 transition-colors',
                                            copied && 'text-success-600 border-success-500 bg-success-50',
                                        )}
                                    >
                                        {copied ? (
                                            <Check className="w-3.5 h-3.5" weight="duotone" />
                                        ) : (
                                            <Copy className="w-3.5 h-3.5" weight="duotone" />
                                        )}
                                        {copied ? 'Copied' : 'Copy'}
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
