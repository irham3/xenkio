'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';

type Mode = 'encode' | 'decode';

const MODES = [
    { value: 'encode', label: 'Encode' },
    { value: 'decode', label: 'Decode' },
] as const;

const EXAMPLES = {
    encode: { from: 'café & crème?', to: 'caf%C3%A9%20%26%20cr%C3%A8me%3F' },
    decode: { from: 'caf%C3%A9%20%26%20cr%C3%A8me%3F', to: 'café & crème?' },
} as const;

function convert(input: string, mode: Mode, fullUrl: boolean, plusAsSpace: boolean) {
    if (!input) return { output: '', error: '' };
    try {
        if (mode === 'encode') return { output: (fullUrl ? encodeURI : encodeURIComponent)(input), error: '' };
        const source = plusAsSpace ? input.replace(/\+/g, ' ') : input;
        return { output: (fullUrl ? decodeURI : decodeURIComponent)(source), error: '' };
    } catch {
        return {
            output: '',
            error:
                mode === 'encode'
                    ? 'The text contains a broken character (an unpaired surrogate).'
                    : 'Invalid escape sequence: every % must be followed by two hex digits forming valid UTF-8.',
        };
    }
}

export default function UrlEncoderClient() {
    const [input, setInput] = useState('');
    const [mode, setMode] = useState<Mode>('encode');
    const [fullUrl, setFullUrl] = useState(false);
    const [plusAsSpace, setPlusAsSpace] = useState(false);
    const settled = useDeferredValue(input);
    const { output, error } = useMemo(
        () => convert(settled, mode, fullUrl, plusAsSpace),
        [settled, mode, fullUrl, plusAsSpace],
    );
    const encoding = mode === 'encode';
    const example = EXAMPLES[mode];

    return (
        <Spread
            toolbar={
                <>
                    <Choices legend="What to do" name="url-mode" value={mode} options={MODES} onChange={setMode} />
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                        <input
                            type="checkbox"
                            checked={fullUrl}
                            onChange={(event) => setFullUrl(event.target.checked)}
                            className="size-[1.125rem] shrink-0 accent-primary"
                        />
                        Treat as a full URL (keep : / ? &amp; = #)
                    </label>
                    {!encoding && (
                        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                            <input
                                type="checkbox"
                                checked={plusAsSpace}
                                onChange={(event) => setPlusAsSpace(event.target.checked)}
                                className="size-[1.125rem] shrink-0 accent-primary"
                            />
                            Read + as a space (forms and query strings)
                        </label>
                    )}
                </>
            }
        >
            <Leaf
                title={encoding ? 'Text to encode' : 'URL to decode'}
                htmlFor="input-text"
                foot={`${input.length.toLocaleString()} characters`}
            >
                <textarea
                    id="input-text"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder={encoding ? 'Type or paste text' : 'Paste URL encoded text'}
                    spellCheck={false}
                    className="ruled break-all"
                />
            </Leaf>
            <Leaf
                title={encoding ? 'Encoded' : 'Decoded'}
                actions={output && <CopyButton value={output} variant="default" />}
                foot={output && `${output.length.toLocaleString()} characters`}
            >
                {error ? (
                    <ErrorSlip>{error}</ErrorSlip>
                ) : output ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-all whitespace-pre-wrap">
                        {output}
                    </pre>
                ) : (
                    <Example from={example.from} to={example.to} onTry={() => setInput(example.from)} />
                )}
            </Leaf>
        </Spread>
    );
}
