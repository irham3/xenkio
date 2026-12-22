'use client';

import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { CopyButton } from '@/components/shared';
import { Choices, Example, Leaf, Spread } from '@/components/tools/spread';
import { useHtmlEntityEncoder } from '../hooks/use-html-entity-encoder';
import { SAMPLE_HTML } from '../constants';

const MODES = [
    { value: 'encode', label: 'Encode' },
    { value: 'decode', label: 'Decode' },
] as const;

const EXAMPLES = {
    encode: { from: '<b>Fish & chips</b>', to: '&lt;b&gt;Fish &amp; chips&lt;/b&gt;' },
    decode: { from: 'Caf&#233; &amp; bar &copy;', to: 'Café & bar ©' },
} as const;

export function HtmlEntityEncoder() {
    const { options, output, stats, updateOption } = useHtmlEntityEncoder();
    const encoding = options.mode === 'encode';
    const example = EXAMPLES[options.mode];

    const handleDownload = () => {
        // Plain text, so a decoded file is never opened as a live page.
        const blob = new Blob([output], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = encoding ? 'encoded.txt' : 'decoded.txt';
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <Spread
            toolbar={
                <>
                    <Choices
                        legend="What to do"
                        name="entity-mode"
                        value={options.mode}
                        options={MODES}
                        onChange={(mode) => updateOption('mode', mode)}
                    />
                    {encoding ? (
                        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                            <input
                                type="checkbox"
                                checked={options.encodeNonAscii}
                                onChange={(event) => updateOption('encodeNonAscii', event.target.checked)}
                                className="size-[1.125rem] shrink-0 accent-primary"
                            />
                            Also encode non-ASCII characters
                        </label>
                    ) : (
                        <p className="py-2 text-gray-600">All named and numeric entities are decoded</p>
                    )}
                </>
            }
        >
            <Leaf
                title={encoding ? 'HTML to encode' : 'Entities to decode'}
                htmlFor="html-input"
                actions={
                    <button type="button" onClick={() => updateOption('input', SAMPLE_HTML)} className="link-action">
                        Use the sample
                    </button>
                }
                foot={`${options.input.length.toLocaleString()} characters`}
            >
                <textarea
                    id="html-input"
                    value={options.input}
                    onChange={(event) => updateOption('input', event.target.value)}
                    placeholder={encoding ? 'Paste HTML or text' : 'Paste text with entities'}
                    spellCheck={false}
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title={encoding ? 'Encoded' : 'Decoded'}
                actions={
                    output && (
                        <>
                            <button type="button" onClick={handleDownload} className="btn-secondary px-4">
                                <DownloadSimple aria-hidden="true" weight="bold" className="size-4" />
                                Download
                            </button>
                            <CopyButton value={output} variant="default" />
                        </>
                    )
                }
                foot={
                    stats &&
                    `${stats.originalChars.toLocaleString()} characters became ${stats.resultChars.toLocaleString()} (${
                        stats.sizeDiff > 0 ? '+' : ''
                    }${stats.sizeDiff.toLocaleString()}), ${stats.entitiesCount.toLocaleString()} entities`
                }
            >
                {output ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-all whitespace-pre-wrap">
                        {output}
                    </pre>
                ) : (
                    <Example from={example.from} to={example.to} onTry={() => updateOption('input', example.from)} />
                )}
            </Leaf>
        </Spread>
    );
}
