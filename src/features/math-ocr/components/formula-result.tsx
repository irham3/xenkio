'use client';

import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useFlash } from '@/hooks/use-flash';

function render(latex: string) {
    if (!latex.trim()) return null;
    try {
        return katex.renderToString(latex, { displayMode: true, output: 'htmlAndMathml', strict: false });
    } catch {
        return null;
    }
}

export function FormulaResult({ latex, onChange }: { latex: string; onChange: (latex: string) => void }) {
    const [copied, setCopied] = useFlash<string>();
    const preview = useMemo(() => render(latex), [latex]);
    const mathml = preview?.match(/<math[\s\S]*<\/math>/)?.[0];

    const copy = async (label: string, text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(`${label} copied`);
        } catch {
            setCopied('Copying is blocked in this browser. Select the text and copy it.');
        }
    };

    return (
        <div className="space-y-4">
            <label className="space-y-2">
                <span className="block font-medium text-ink">LaTeX</span>
                <textarea
                    value={latex}
                    rows={5}
                    spellCheck={false}
                    onChange={(event) => onChange(event.target.value)}
                    className="field w-full resize-y p-3 font-mono text-[0.9375rem]"
                />
            </label>
            <div className="space-y-2">
                <p className="font-medium text-ink">Preview</p>
                {preview ? (
                    <div
                        className="overflow-x-auto py-2 text-lg text-ink"
                        dangerouslySetInnerHTML={{ __html: preview }}
                    />
                ) : (
                    <p role="status" className="text-gray-600">
                        Check the LaTeX. This formula can’t be previewed or copied as MathML yet.
                    </p>
                )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="btn-primary" onClick={() => void copy('LaTeX', latex)}>
                    Copy LaTeX
                </button>
                <button
                    type="button"
                    className="btn-secondary"
                    disabled={!mathml}
                    onClick={() => {
                        if (mathml) void copy('MathML', mathml);
                    }}
                >
                    Copy MathML
                </button>
                <span role="status" className="text-gray-600">
                    {copied}
                </span>
            </div>
        </div>
    );
}
