'use client';

import { useMemo } from 'react';
import { markdownToSafeHtml, sanitizeHtml } from '@/lib/safe-html';
import { joinText, stripAnsi, type Output } from '../lib/notebook';

/** Styling for HTML made by a notebook, which arrives with no classes of its own. */
export const RICH_TEXT =
    'overflow-x-auto text-sm leading-relaxed text-ink [&_a]:underline [&_code]:font-mono [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-base [&_h3]:font-semibold [&_img]:max-w-full [&_li]:ml-5 [&_ol]:list-decimal [&_p]:my-2 [&_pre]:overflow-x-auto [&_pre]:font-mono [&_table]:border-collapse [&_td]:border [&_td]:border-gray-200 [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-gray-200 [&_th]:px-2 [&_th]:py-1 [&_ul]:list-disc';

const Plain = ({ text, error }: { text: string; error?: boolean }) => (
    <pre
        className={`overflow-x-auto font-mono text-[0.9375rem] leading-6 whitespace-pre-wrap ${error ? 'text-red-700 dark:text-red-400' : 'text-ink'}`}
    >
        {text}
    </pre>
);

function Picture({ src }: { src: string }) {
    // eslint-disable-next-line @next/next/no-img-element -- a data address made by the notebook
    return <img src={src} alt="Output of the cell above" className="max-w-full bg-white" />;
}

/** The richest form of a result that can be shown without running anything from it. */
function Rich({ data }: { data: Record<string, unknown> }) {
    const text = (mime: string) => joinText(data[mime]);
    const html = useMemo(() => {
        if (data['text/html']) return sanitizeHtml(joinText(data['text/html']));
        if (data['text/markdown']) return markdownToSafeHtml(joinText(data['text/markdown']));
        return '';
    }, [data]);

    if (html) return <div className={RICH_TEXT} dangerouslySetInnerHTML={{ __html: html }} />;
    for (const mime of ['image/png', 'image/jpeg']) {
        if (data[mime]) return <Picture src={`data:${mime};base64,${text(mime).replace(/\s/g, '')}`} />;
    }
    if (data['image/svg+xml']) {
        return <Picture src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(text('image/svg+xml'))}`} />;
    }
    return <Plain text={text('text/plain') || '[This output type cannot be shown here.]'} />;
}

export function CellOutput({ output }: { output: Output }) {
    if (output.output_type === 'stream') {
        return <Plain text={stripAnsi(joinText(output.text))} error={output.name === 'stderr'} />;
    }
    if (output.output_type === 'error') {
        const lines = Array.isArray(output.traceback) ? output.traceback.join('\n') : '';
        const traceback = lines || `${output.ename}: ${output.evalue}`;
        return <Plain text={stripAnsi(traceback)} error />;
    }
    return <Rich data={output.data ?? {}} />;
}
