'use client';

import { ArrowsLeftRight, Play, Stop } from '@phosphor-icons/react/dist/ssr';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';
import { MORSE_MODES } from '@/features/morse-code/constants';
import { useMorse } from '@/features/morse-code/hooks/use-morse';
import { useMorsePlayer } from '@/features/morse-code/hooks/use-morse-player';
import { processMorse } from '@/features/morse-code/lib/morse-utils';
import { MorseStrip } from '@/features/morse-code/components/morse-strip';

// shortcut: all tones are scheduled up front, so very long messages are not playable.
const MAX_PLAYABLE_LENGTH = 3000;

const MODES = MORSE_MODES.map((mode) => ({ value: mode.id, label: mode.name }));

const EXAMPLES = { encode: 'SOS help', decode: '... --- ... / .... . .-.. .--.' } as const;

export default function MorseCodeClient() {
    const { options, result, updateOption, swapInputOutput } = useMorse();
    const { isPlaying, play, stop } = useMorsePlayer();
    const encoding = options.mode === 'encode';
    const output = result && !result.error ? result.output : '';
    const morse = !output ? '' : encoding ? output : options.input;
    const example = EXAMPLES[options.mode];

    return (
        <Spread
            toolbar={
                <Choices
                    legend="Morse code mode"
                    name="morse-mode"
                    value={options.mode}
                    options={MODES}
                    onChange={(mode) => {
                        stop();
                        updateOption('mode', mode);
                    }}
                />
            }
        >
            <Leaf
                title={encoding ? 'Text to encode' : 'Morse code to decode'}
                htmlFor="input-text"
                actions={
                    output && (
                        <button
                            type="button"
                            onClick={() => {
                                stop();
                                swapInputOutput();
                            }}
                            className="link-action"
                        >
                            <ArrowsLeftRight aria-hidden="true" weight="bold" className="size-4" />
                            Swap sides
                        </button>
                    )
                }
                foot={`${options.input.length.toLocaleString()} characters`}
            >
                <textarea
                    id="input-text"
                    value={options.input}
                    onChange={(event) => {
                        stop();
                        updateOption('input', event.target.value);
                    }}
                    placeholder={encoding ? 'Type or paste text' : 'Dots, dashes, spaces and / between words'}
                    spellCheck={false}
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title={encoding ? 'Morse code' : 'Decoded text'}
                actions={
                    output && (
                        <>
                            <button
                                type="button"
                                onClick={() => (isPlaying ? stop() : play(morse))}
                                disabled={!isPlaying && morse.length > MAX_PLAYABLE_LENGTH}
                                title={
                                    morse.length > MAX_PLAYABLE_LENGTH ? 'Too long to play' : 'Play as audio (20 WPM)'
                                }
                                className="btn-primary"
                            >
                                {isPlaying ? (
                                    <Stop aria-hidden="true" className="size-4" weight="fill" />
                                ) : (
                                    <Play aria-hidden="true" className="size-4" weight="fill" />
                                )}
                                {isPlaying ? 'Stop' : 'Play'}
                            </button>
                            <CopyButton value={output} />
                        </>
                    )
                }
                foot={
                    <span aria-live="polite" className="break-all">
                        {result?.warning ??
                            (output &&
                                `${options.input.length.toLocaleString()} characters became ${output.length.toLocaleString()}`)}
                    </span>
                }
            >
                {result?.error ? (
                    <ErrorSlip>{result.error}</ErrorSlip>
                ) : output ? (
                    <>
                        <MorseStrip morse={morse} />
                        <pre
                            tabIndex={0}
                            aria-label="Result"
                            className={`ruled max-h-48 min-h-24 break-words whitespace-pre-wrap ${encoding ? '' : 'text-xl'}`}
                        >
                            {output}
                        </pre>
                    </>
                ) : (
                    <Example
                        from={example}
                        to={processMorse({ mode: options.mode, input: example }).output}
                        onTry={() => updateOption('input', example)}
                    />
                )}
            </Leaf>
        </Spread>
    );
}
