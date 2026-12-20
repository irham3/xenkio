'use client';

import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { Button } from '@/components/ui/button';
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
        <div className="panel grid gap-4 p-4 sm:p-5 lg:grid-cols-2">
            <label className="space-y-2">
                <span className="block text-sm font-semibold text-ink">LaTeX</span>
                <textarea
                    value={latex}
                    rows={5}
                    spellCheck={false}
                    onChange={(event) => onChange(event.target.value)}
                    className="field w-full resize-y p-3 font-mono text-sm"
                />
            </label>
            <div className="space-y-2">
                <p className="text-sm font-semibold text-ink">Preview</p>
                {preview ? (
                    <div
                        className="overflow-x-auto py-2 text-lg text-ink"
                        dangerouslySetInnerHTML={{ __html: preview }}
                    />
                ) : (
                    <p role="status" className="text-sm text-gray-600">
                        Check the LaTeX. This formula can’t be previewed or copied as MathML yet.
                    </p>
                )}
            </div>
            <div className="flex flex-wrap items-center gap-2 lg:col-span-2">
                <Button type="button" className="min-h-11" onClick={() => void copy('LaTeX', latex)}>
                    Copy LaTeX
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    disabled={!mathml}
                    onClick={() => {
                        if (mathml) void copy('MathML', mathml);
                    }}
                >
                    Copy MathML
                </Button>
                <span role="status" className="text-sm text-gray-600">
                    {copied}
                </span>
            </div>
        </div>
    );
}
