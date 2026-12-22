'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { ArrowsLeftRight } from '@phosphor-icons/react/dist/ssr';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';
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

const MODES = [
    { value: 'encode', label: 'Text to binary' },
    { value: 'decode', label: 'Binary to text' },
] as const;

const SEPARATOR_OPTIONS = SEPARATORS.map((item) => ({ value: item.id, label: item.label }));

export function BinaryConverterTool() {
    const [mode, setMode] = useState<BinaryMode>('encode');
    const [separator, setSeparator] = useState<BinarySeparator>('space');
    const [input, setInput] = useState('');
    const deferredInput = useDeferredValue(input);
    const encoding = mode === 'encode';

    const result = useMemo<BinaryConversion | null>(() => {
        const hasInput = mode === 'encode' ? deferredInput.length > 0 : deferredInput.trim().length > 0;
        if (!hasInput) return null;

        return mode === 'encode' ? encodeTextToBinary(deferredInput, separator) : decodeBinaryToText(deferredInput);
    }, [deferredInput, mode, separator]);

    const inputLength = useMemo(() => Array.from(deferredInput).length, [deferredInput]);
    const output = result && !result.error ? result.output : '';
    const exampleText = encodeTextToBinary('Hi', separator).output;
    const example = encoding ? { from: 'Hi', to: exampleText } : { from: exampleText, to: 'Hi' };

    const handleSwap = () => {
        setMode(encoding ? 'decode' : 'encode');
        setInput(output);
    };

    return (
        <Spread
            toolbar={
                <>
                    <Choices legend="What to do" name="binary-mode" value={mode} options={MODES} onChange={setMode} />
                    {encoding && (
                        <div className="flex flex-wrap items-center gap-x-4">
                            <span aria-hidden="true" className="text-gray-600">
                                Between bytes
                            </span>
                            <Choices
                                legend="Between bytes"
                                name="binary-separator"
                                value={separator}
                                options={SEPARATOR_OPTIONS}
                                onChange={setSeparator}
                            />
                        </div>
                    )}
                </>
            }
        >
            <Leaf
                title={encoding ? 'Your text' : 'Binary'}
                htmlFor="binary-input"
                actions={
                    output && (
                        <button type="button" onClick={handleSwap} className="link-action">
                            <ArrowsLeftRight aria-hidden="true" weight="bold" className="size-4" />
                            Swap sides
                        </button>
                    )
                }
                foot={`${inputLength.toLocaleString('en-US')} characters`}
            >
                <textarea
                    id="binary-input"
                    spellCheck={false}
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder={encoding ? 'Type or paste text' : 'Paste binary, eight bits to a byte'}
                    className="ruled break-all"
                />
            </Leaf>
            <Leaf
                title={encoding ? 'Binary' : 'Decoded text'}
                actions={output && <CopyButton value={output} variant="default" />}
                foot={
                    output &&
                    `${result?.byteCount.toLocaleString('en-US')} bytes, ${Array.from(output).length.toLocaleString('en-US')} characters${
                        output.length > PREVIEW_LIMIT ? '. Preview is shortened, Copy includes everything' : ''
                    }`
                }
            >
                {result?.error ? (
                    <ErrorSlip>{result.error}</ErrorSlip>
                ) : output ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-all whitespace-pre-wrap">
                        {output.slice(0, PREVIEW_LIMIT)}
                    </pre>
                ) : (
                    <Example from={example.from} to={example.to} onTry={() => setInput(example.from)} />
                )}
            </Leaf>
        </Spread>
    );
}
