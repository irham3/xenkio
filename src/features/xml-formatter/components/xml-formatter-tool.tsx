'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { CheckCircle, Copy, DownloadSimple, Trash, XCircle } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { formatXml } from '../lib/format-xml';
import { validateXml, type XmlError } from '../lib/parse-error';

const STYLES = { '2': '  ', '4': '    ', tab: '\t', minify: '' } as const;
const STYLE_LABELS: Record<keyof typeof STYLES, string> = {
    '2': '2 spaces',
    '4': '4 spaces',
    tab: 'Tabs',
    minify: 'Minify',
};

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<catalog><!-- two books --><book id="1"><title>Field Notes</title><price currency="USD">12.50</price></book><book id="2"><title>Tea &amp; Maps</title><price currency="USD">9.00</price></book></catalog>`;

export function XmlFormatterTool() {
    const [input, setInput] = useState('');
    const [style, setStyle] = useState<keyof typeof STYLES>('2');
    // Keeps typing responsive on large documents.
    const source = useDeferredValue(input);

    const result = useMemo((): { output: string; error: XmlError | null } | null => {
        if (!source.trim()) return null;
        const error = validateXml(source);
        return { error, output: error ? '' : formatXml(source, STYLES[style]) };
    }, [source, style]);

    const output = result?.output ?? '';
    const error = result?.error;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(output);
            toast.success('Copied to clipboard');
        } catch {
            toast.error('Failed to copy');
        }
    };

    const download = () => {
        const url = URL.createObjectURL(new Blob([output], { type: 'application/xml' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = style === 'minify' ? 'minified.xml' : 'formatted.xml';
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] space-y-4 px-4 py-8 sm:px-8">
            <fieldset className="flex flex-wrap gap-2">
                <legend className="sr-only">Output style</legend>
                {(Object.keys(STYLES) as (keyof typeof STYLES)[]).map((id) => (
                    <label
                        key={id}
                        className={cn(
                            'flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand',
                            style === id
                                ? 'border-ink bg-solid text-white'
                                : 'border-gray-300 bg-surface text-gray-700',
                        )}
                    >
                        <input
                            type="radio"
                            name="xml-style"
                            className="sr-only"
                            checked={style === id}
                            onChange={() => setStyle(id)}
                        />
                        {STYLE_LABELS[id]}
                    </label>
                ))}
            </fieldset>

            <div className="grid gap-4 lg:grid-cols-2">
                <div className="panel flex h-[32rem] min-w-0 flex-col gap-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="font-semibold text-ink">Input XML</h2>
                        <div className="flex gap-1">
                            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>
                                Sample
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setInput('')}
                                disabled={!input}
                                aria-label="Clear input"
                            >
                                <Trash className="size-4" weight="bold" />
                            </Button>
                        </div>
                    </div>
                    <Textarea
                        aria-label="Input XML"
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        placeholder="Paste your XML here..."
                        spellCheck={false}
                        className="field min-h-0 flex-1 resize-none font-mono text-sm"
                    />
                </div>

                <div className="panel flex h-[32rem] min-w-0 flex-col gap-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="font-semibold text-ink">Output</h2>
                        <div className="flex items-center gap-1">
                            {result && (
                                <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-ink">
                                    {error ? (
                                        <XCircle className="size-4 text-error-600" weight="bold" aria-hidden="true" />
                                    ) : (
                                        <CheckCircle
                                            className="size-4 text-success-600"
                                            weight="bold"
                                            aria-hidden="true"
                                        />
                                    )}
                                    {error ? 'Not well formed' : 'Well formed'}
                                </p>
                            )}
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={copy}
                                disabled={!output}
                                aria-label="Copy output"
                            >
                                <Copy className="size-4" weight="bold" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={download}
                                disabled={!output}
                                aria-label="Download output"
                            >
                                <DownloadSimple className="size-4" weight="bold" />
                            </Button>
                        </div>
                    </div>
                    {error ? (
                        <div role="alert" className="rounded-xl border border-error-500/40 bg-error-50 p-4 text-sm">
                            <p className="font-semibold text-error-600">
                                {error.line === undefined
                                    ? 'Parse error'
                                    : `Error at line ${error.line}, column ${error.column}`}
                            </p>
                            <p className="mt-1 break-words text-error-600">{error.message}</p>
                        </div>
                    ) : (
                        <Textarea
                            aria-label="Output XML"
                            value={output}
                            readOnly
                            placeholder="Result will appear here..."
                            spellCheck={false}
                            wrap="off"
                            className="field min-h-0 flex-1 resize-none font-mono text-sm"
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
