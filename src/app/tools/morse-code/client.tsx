'use client';

import { useMorse } from '@/features/morse-code/hooks/use-morse';
import { useMorsePlayer } from '@/features/morse-code/hooks/use-morse-player';
import { MORSE_MODES } from '@/features/morse-code/constants';
import { Button } from '@/components/ui/button';
import { ArrowsLeftRight, FileCode, FileText, Play, Stop, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { CopyButton, ClearButton, EmptyState } from '@/components/shared';

// shortcut: all tones are scheduled up front, so very long messages are not playable.
const MAX_PLAYABLE_LENGTH = 3000;

export default function MorseCodeClient() {
    const { options, result, updateOption, swapInputOutput, clear } = useMorse();
    const { isPlaying, play, stop } = useMorsePlayer();
    const morse = !result || result.error ? '' : options.mode === 'encode' ? result.output : options.input;

    return (
        <div className="w-full">
            <div
                className="mb-4 flex w-full gap-1 rounded-full bg-washi-deep p-1 sm:w-fit"
                role="tablist"
                aria-label="Morse code mode selection"
            >
                {MORSE_MODES.map((mode) => (
                    <button
                        key={mode.id}
                        role="tab"
                        aria-selected={options.mode === mode.id}
                        onClick={() => {
                            stop();
                            updateOption('mode', mode.id);
                        }}
                        className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium text-ink transition-colors aria-selected:bg-solid aria-selected:text-white sm:flex-none"
                    >
                        {mode.id === 'encode' ? (
                            <FileCode className="w-4 h-4" weight="duotone" />
                        ) : (
                            <FileText className="w-4 h-4" weight="duotone" />
                        )}
                        {mode.name}
                    </button>
                ))}
            </div>

            <div className="panel grid lg:grid-cols-2">
                {/* Input */}
                <div className="flex min-w-0 flex-col gap-3 border-b border-gray-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
                    <div className="flex min-h-11 items-center justify-between gap-3">
                        <label htmlFor="input-text" className="text-sm font-semibold text-ink">
                            {options.mode === 'encode' ? 'Text to encode' : 'Morse code to decode'}
                        </label>
                        <span className="text-xs tabular-nums text-gray-600">{options.input.length} chars</span>
                    </div>

                    <textarea
                        id="input-text"
                        value={options.input}
                        onChange={(e) => {
                            stop();
                            updateOption('input', e.target.value);
                        }}
                        placeholder={
                            options.mode === 'encode'
                                ? 'Type or paste text'
                                : 'e.g. .... . .-.. .-.. --- / .-- --- .-. .-.. -..'
                        }
                        className="field min-h-56 flex-1 resize-none font-mono text-sm leading-relaxed"
                    />

                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            onClick={() => {
                                stop();
                                swapInputOutput();
                            }}
                            disabled={!result?.output || !!result.error}
                            className="flex-1 gap-2"
                        >
                            <ArrowsLeftRight className="w-4 h-4" weight="duotone" />
                            Swap
                        </Button>
                        <ClearButton
                            onClick={() => {
                                stop();
                                clear();
                            }}
                            disabled={!options.input}
                            className="h-11 flex-1"
                        />
                    </div>
                </div>

                {/* Output */}
                <div className="flex min-w-0 flex-col gap-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-sm font-semibold text-ink">
                            {options.mode === 'encode' ? 'Morse code output' : 'Decoded text'}
                        </h2>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                onClick={() => (isPlaying ? stop() : play(morse))}
                                disabled={!isPlaying && (!morse || morse.length > MAX_PLAYABLE_LENGTH)}
                                title={
                                    morse.length > MAX_PLAYABLE_LENGTH ? 'Too long to play' : 'Play as audio (20 WPM)'
                                }
                                className="gap-2"
                            >
                                {isPlaying ? (
                                    <Stop className="w-4 h-4" weight="duotone" />
                                ) : (
                                    <Play className="w-4 h-4" weight="duotone" />
                                )}
                                {isPlaying ? 'Stop' : 'Play'}
                            </Button>
                            {result?.output && !result.error && <CopyButton value={result.output} className="h-11" />}
                        </div>
                    </div>

                    <div className="flex flex-1 flex-col" aria-live="polite" aria-label="Conversion result">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={result?.error ? 'error' : result?.output ? 'output' : 'empty'}
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -5 }}
                                transition={{ duration: 0.2 }}
                                className={cn(
                                    'min-h-56 max-h-96 w-full flex-1 overflow-auto whitespace-pre-wrap break-words rounded-[0.875rem] border p-4 font-mono text-sm leading-relaxed',
                                    result?.error
                                        ? 'border-error-500/40 bg-error-50 text-error-600'
                                        : 'border-gray-300 bg-washi text-ink',
                                )}
                            >
                                {result?.error ? (
                                    <div className="flex h-full flex-col items-center justify-center gap-3 py-8 font-sans">
                                        <WarningCircle className="h-8 w-8" weight="duotone" />
                                        <p className="font-semibold">
                                            {options.mode === 'encode' ? 'Encoding error' : 'Decoding error'}
                                        </p>
                                        <p className="max-w-62.5 text-center text-xs">{result.error}</p>
                                    </div>
                                ) : result?.output ? (
                                    result.output
                                ) : (
                                    <EmptyState className="h-full font-sans">Output appears here</EmptyState>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {result?.warning && (
                        <p role="status" className="break-all text-xs text-gray-600">
                            {result.warning}
                        </p>
                    )}

                    {result?.output && !result.error && (
                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
                            <span>
                                Input: <strong className="font-semibold text-ink">{options.input.length}</strong> chars
                            </span>
                            <span aria-hidden="true">→</span>
                            <span>
                                Output: <strong className="font-semibold text-ink">{result.output.length}</strong> chars
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
