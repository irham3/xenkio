'use client';

import { useEffect, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';
import { INDENT_SIZES, SAMPLE_JS } from '../constants';
import { useJsMinifier } from '../hooks/use-js-minifier';

type Mode = 'minify' | 'beautify';

const MODES = [
    { value: 'minify', label: 'Minify' },
    { value: 'beautify', label: 'Beautify' },
] as const;

const EXAMPLES = {
    minify: { from: 'const a = 1; // one', to: 'const a=1;' },
    beautify: { from: 'if(a){b();}', to: 'if (a) {\n  b();\n}' },
} as const;

const kilobytes = (bytes: number) => `${(bytes / 1024).toFixed(2)} KB`;

export function JsMinifier() {
    const { options, result, stats, isProcessing, updateOption, minify, beautify, loadSample } = useJsMinifier();
    const [mode, setMode] = useState<Mode>('minify');
    const example = EXAMPLES[mode];
    const output = result && !result.error ? result.output : '';

    // Runs shortly after typing pauses; large files wait longer.
    useEffect(() => {
        const timer = setTimeout(mode === 'minify' ? minify : beautify, options.js.length > 200_000 ? 800 : 150);
        return () => clearTimeout(timer);
    }, [mode, minify, beautify, options.js.length]);

    const handleDownload = () => {
        const url = URL.createObjectURL(new Blob([output], { type: 'application/javascript' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = mode === 'minify' ? 'minified.js' : 'beautified.js';
        link.click();
        URL.revokeObjectURL(url);
    };

    const saved = stats && stats.originalSize > 0 ? Math.round((1 - stats.resultSize / stats.originalSize) * 100) : 0;

    return (
        <Spread
            toolbar={
                <>
                    <Choices
                        legend="What to do"
                        name="js-minifier-mode"
                        value={mode}
                        options={MODES}
                        onChange={setMode}
                    />
                    {mode === 'beautify' && (
                        <label className="flex min-h-11 items-center gap-2 text-ink">
                            Indent size
                            <select
                                value={options.indentSize}
                                onChange={(event) => {
                                    const size = INDENT_SIZES.find((entry) => String(entry.id) === event.target.value);
                                    if (size) updateOption('indentSize', size.id);
                                }}
                                className="field w-auto"
                            >
                                {INDENT_SIZES.map((size) => (
                                    <option key={size.id} value={size.id}>
                                        {size.label} spaces
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                </>
            }
        >
            <Leaf
                title="Your JavaScript"
                htmlFor="js-input"
                actions={
                    <button type="button" onClick={() => loadSample(SAMPLE_JS)} className="link-action">
                        Use the sample
                    </button>
                }
                foot={`${options.js.length.toLocaleString()} characters`}
            >
                <textarea
                    id="js-input"
                    value={options.js}
                    onChange={(event) => updateOption('js', event.target.value)}
                    placeholder="Paste your JavaScript"
                    spellCheck={false}
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title={mode === 'minify' ? 'Minified' : 'Beautified'}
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
                    <span aria-live="polite">
                        {isProcessing
                            ? 'Working'
                            : output &&
                              stats &&
                              `${stats.originalLines} lines became ${stats.resultLines}, ${result?.executionTime.toFixed(1)} ms`}
                    </span>
                }
            >
                {output && stats && (
                    <p className="flex flex-wrap items-baseline gap-x-3 text-ink">
                        <span className="text-3xl font-semibold tabular-nums">
                            {kilobytes(stats.originalSize)} → {kilobytes(stats.resultSize)}
                        </span>
                        <span className="bg-[#ffe08a] px-1 text-[#0a1a2a]">
                            {saved >= 0 ? `${saved}% smaller` : `${-saved}% larger`}
                        </span>
                    </p>
                )}
                {result?.error ? (
                    <ErrorSlip>{result.error}</ErrorSlip>
                ) : output ? (
                    <pre
                        tabIndex={0}
                        aria-label="Result"
                        className={`ruled ${mode === 'minify' ? 'break-all whitespace-pre-wrap' : 'whitespace-pre'}`}
                    >
                        {output}
                    </pre>
                ) : (
                    <Example from={example.from} to={example.to} onTry={() => loadSample(example.from)} />
                )}
            </Leaf>
        </Spread>
    );
}
