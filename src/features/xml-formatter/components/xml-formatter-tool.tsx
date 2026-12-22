'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';
import { formatXml } from '../lib/format-xml';
import { validateXml, type XmlError } from '../lib/parse-error';

const STYLES = { '2': '  ', '4': '    ', tab: '\t', minify: '' } as const;
type Style = keyof typeof STYLES;

const STYLE_OPTIONS = [
    { value: '2', label: '2 spaces' },
    { value: '4', label: '4 spaces' },
    { value: 'tab', label: 'Tabs' },
    { value: 'minify', label: 'Minify' },
] as const;

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<catalog><!-- two books --><book id="1"><title>Field Notes</title><price currency="USD">12.50</price></book><book id="2"><title>Tea &amp; Maps</title><price currency="USD">9.00</price></book></catalog>`;

const EXAMPLE = '<a><b>1</b></a>';
const EXAMPLE_OUTPUT: Record<Style, string> = {
    '2': '<a>\n  <b>1</b>\n</a>',
    '4': '<a>\n    <b>1</b>\n</a>',
    tab: '<a>\n\t<b>1</b>\n</a>',
    minify: EXAMPLE,
};

export function XmlFormatterTool() {
    const [input, setInput] = useState('');
    const [style, setStyle] = useState<Style>('2');
    // Keeps typing responsive on large documents.
    const source = useDeferredValue(input);

    const result = useMemo((): { output: string; error: XmlError | null } | null => {
        if (!source.trim()) return null;
        const error = validateXml(source);
        return { error, output: error ? '' : formatXml(source, STYLES[style]) };
    }, [source, style]);

    const output = result?.output ?? '';
    const error = result?.error;

    const download = () => {
        const url = URL.createObjectURL(new Blob([output], { type: 'application/xml' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = style === 'minify' ? 'minified.xml' : 'formatted.xml';
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <Spread
            toolbar={
                <Choices
                    legend="Output style"
                    name="xml-style"
                    value={style}
                    options={STYLE_OPTIONS}
                    onChange={setStyle}
                />
            }
        >
            <Leaf
                title="XML"
                htmlFor="xml-input"
                actions={
                    <button type="button" onClick={() => setInput(SAMPLE)} className="link-action">
                        Use the sample
                    </button>
                }
                foot={`${input.length.toLocaleString()} characters`}
            >
                <textarea
                    id="xml-input"
                    aria-label="Input XML"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Paste your XML"
                    spellCheck={false}
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title={style === 'minify' ? 'Minified' : 'Formatted'}
                actions={
                    output && (
                        <>
                            <button type="button" onClick={download} className="btn-secondary px-4">
                                <DownloadSimple aria-hidden="true" weight="bold" className="size-4" />
                                Download
                            </button>
                            <CopyButton value={output} variant="default" />
                        </>
                    )
                }
                foot={result && <p role="status">{error ? 'Not well formed' : 'Well formed'}</p>}
            >
                {error ? (
                    <ErrorSlip>
                        <p>
                            {error.line === undefined
                                ? 'Parse error'
                                : `Error at line ${error.line}, column ${error.column}`}
                        </p>
                        <p className="break-words">{error.message}</p>
                    </ErrorSlip>
                ) : output ? (
                    <pre tabIndex={0} aria-label="Output XML" className="ruled whitespace-pre">
                        {output}
                    </pre>
                ) : (
                    <Example from={EXAMPLE} to={EXAMPLE_OUTPUT[style]} onTry={() => setInput(EXAMPLE)} />
                )}
            </Leaf>
        </Spread>
    );
}
