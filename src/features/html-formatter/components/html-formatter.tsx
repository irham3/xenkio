'use client';

import { useEffect, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';
import { useHandedText } from '@/components/tools/use-handed-text';
import { Switch } from '@/components/ui/switch';
import { INDENT_TYPES, INDENT_SIZES, WRAP_LINE_LENGTHS, WRAP_ATTRIBUTES_OPTIONS, SAMPLE_HTML } from '../constants';
import { useHtmlFormatter } from '../hooks/use-html-formatter';

type Mode = 'format' | 'minify';

const MODES = [
    { value: 'format', label: 'Format' },
    { value: 'minify', label: 'Minify' },
] as const;

const EXAMPLES = {
    format: { from: '<ul><li>Tea</li></ul>', to: '<ul>\n  <li>Tea</li>\n</ul>' },
    minify: { from: '<ul>\n  <li>Tea</li>\n</ul>', to: '<ul><li>Tea</li></ul>' },
} as const;

interface SettingProps {
    label: string;
    value: string | number;
    options: readonly { id: string | number; label: string }[];
    onChange: (id: string) => void;
}

function Setting({ label, value, options, onChange }: SettingProps) {
    return (
        <label className="flex min-h-11 items-center gap-2 text-ink">
            {label}
            <select value={value} onChange={(event) => onChange(event.target.value)} className="field w-auto">
                {options.map((option) => (
                    <option key={option.id} value={option.id}>
                        {option.label}
                    </option>
                ))}
            </select>
        </label>
    );
}

const kilobytes = (bytes: number) => `${(bytes / 1024).toFixed(2)} KB`;

export function HtmlFormatter() {
    const { options, result, stats, validationError, updateOption, format, minify, loadSample } = useHtmlFormatter();
    useHandedText((text) => updateOption('html', text));
    const [mode, setMode] = useState<Mode>('format');
    const [advanced, setAdvanced] = useState(false);
    const example = EXAMPLES[mode];
    const output = result && !result.error ? result.formatted : '';

    // Runs shortly after typing pauses; large files wait longer.
    useEffect(() => {
        const timer = setTimeout(mode === 'format' ? format : minify, options.html.length > 200_000 ? 800 : 150);
        return () => clearTimeout(timer);
    }, [mode, format, minify, options.html.length]);

    const handleDownload = () => {
        const url = URL.createObjectURL(new Blob([output], { type: 'text/html' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'formatted.html';
        link.click();
        URL.revokeObjectURL(url);
    };

    const wrapDescription = WRAP_ATTRIBUTES_OPTIONS.find((o) => o.id === options.wrapAttributes)?.description;

    return (
        <Spread
            toolbar={
                <div className="w-full py-1">
                    <div className="flex flex-wrap items-center gap-x-8">
                        <Choices legend="What to do" name="html-mode" value={mode} options={MODES} onChange={setMode} />
                        {mode === 'format' && (
                            <>
                                <Setting
                                    label="Indent"
                                    value={options.indentType}
                                    options={INDENT_TYPES}
                                    onChange={(id) => {
                                        const type = INDENT_TYPES.find((entry) => entry.id === id);
                                        if (type) updateOption('indentType', type.id);
                                    }}
                                />
                                <Setting
                                    label="Size"
                                    value={options.indentSize}
                                    options={INDENT_SIZES}
                                    onChange={(id) => {
                                        const size = INDENT_SIZES.find((entry) => String(entry.id) === id);
                                        if (size) updateOption('indentSize', size.id);
                                    }}
                                />
                                <button
                                    type="button"
                                    aria-expanded={advanced}
                                    onClick={() => setAdvanced(!advanced)}
                                    className="link-action"
                                >
                                    Advanced options
                                </button>
                            </>
                        )}
                    </div>
                    {mode === 'format' && advanced && (
                        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
                            <Setting
                                label="Wrap line at"
                                value={options.wrapLineLength}
                                options={WRAP_LINE_LENGTHS.map((length) => ({
                                    id: length.id,
                                    label: length.id > 0 ? `${length.label} characters` : length.label,
                                }))}
                                onChange={(id) => {
                                    const length = WRAP_LINE_LENGTHS.find((entry) => String(entry.id) === id);
                                    if (length) updateOption('wrapLineLength', length.id);
                                }}
                            />
                            <Setting
                                label="Wrap attributes"
                                value={options.wrapAttributes}
                                options={WRAP_ATTRIBUTES_OPTIONS}
                                onChange={(id) => {
                                    const wrap = WRAP_ATTRIBUTES_OPTIONS.find((entry) => entry.id === id);
                                    if (wrap) updateOption('wrapAttributes', wrap.id);
                                }}
                            />
                            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                                <Switch
                                    checked={options.preserveNewlines}
                                    onCheckedChange={(checked) => updateOption('preserveNewlines', checked)}
                                />
                                Preserve newlines
                            </label>
                            <p className="w-full text-gray-600">{wrapDescription}</p>
                        </div>
                    )}
                </div>
            }
        >
            <Leaf
                title="Your HTML"
                htmlFor="html-input"
                actions={
                    <button type="button" onClick={() => loadSample(SAMPLE_HTML)} className="link-action">
                        Use the sample
                    </button>
                }
                foot={`${options.html.length.toLocaleString()} characters`}
            >
                {validationError && <ErrorSlip>{validationError}</ErrorSlip>}
                <textarea
                    id="html-input"
                    value={options.html}
                    onChange={(event) => updateOption('html', event.target.value)}
                    placeholder="Paste your HTML"
                    spellCheck={false}
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title={mode === 'format' ? 'Formatted' : 'Minified'}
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
                    output &&
                    stats &&
                    `${stats.originalLines} lines became ${stats.formattedLines}. ${kilobytes(stats.originalSize)} became ${kilobytes(stats.formattedSize)} (${stats.sizeDiff > 0 ? '+' : ''}${stats.sizeDiff.toLocaleString()} bytes), ${result?.executionTime.toFixed(1)} ms`
                }
            >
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
