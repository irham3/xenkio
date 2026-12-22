'use client';

import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { Receipt, Worksheet } from '@/components/tools/worksheet';
import {
    compositeOver,
    contrastRatio,
    formatRatio,
    nearestPassing,
    normalizeHex,
} from '@/features/color-picker/lib/color-utils';

interface WcagResult {
    label: string;
    threshold: number;
    pass: boolean;
}

function getWcagResults(ratio: number): WcagResult[] {
    return [
        { label: 'AA normal text', threshold: 4.5, pass: ratio >= 4.5 },
        { label: 'AA large text', threshold: 3, pass: ratio >= 3 },
        { label: 'AAA normal text', threshold: 7, pass: ratio >= 7 },
        { label: 'AAA large text', threshold: 4.5, pass: ratio >= 4.5 },
        { label: 'AA UI and graphics', threshold: 3, pass: ratio >= 3 },
    ];
}

interface Suggestion {
    label: string;
    fg: string;
    bg: string;
}

/** Ratio of the color actually painted: a translucent foreground is composited first. */
function paintedRatio(foreground: string, background: string): number {
    return contrastRatio(compositeOver(foreground, background), background);
}

function getSuggestions(foreground: string, background: string): Suggestion[] {
    const current = paintedRatio(foreground, background);
    return [
        { level: 'AA', target: 4.5 },
        { level: 'AAA', target: 7 },
    ]
        .filter(({ target }) => current < target)
        .flatMap(({ level, target }) => {
            const opaqueFg = compositeOver(foreground, background);
            const fg = nearestPassing(opaqueFg, (c) => contrastRatio(c, background) >= target);
            const bg = nearestPassing(background, (c) => paintedRatio(foreground, c) >= target);
            return [
                ...(fg ? [{ label: `Foreground for ${level} ${target}:1`, fg, bg: background }] : []),
                ...(bg ? [{ label: `Background for ${level} ${target}:1`, fg: foreground, bg }] : []),
            ];
        });
}

interface ColorFieldProps {
    id: string;
    label: string;
    value: string;
    allowAlpha?: boolean;
    onChange: (hex: string) => void;
}

function ColorField({ id, label, value, allowAlpha = false, onChange }: ColorFieldProps) {
    // Non-null only while the HEX field is being edited.
    const [draft, setDraft] = useState<string | null>(null);

    return (
        <div className="space-y-1">
            <label htmlFor={id} className="block text-ink">
                {label}
            </label>
            <div className="flex items-center gap-2">
                <input
                    type="color"
                    value={value.slice(0, 7)}
                    // The native picker has no alpha, so keep the current one.
                    onChange={(e) => {
                        setDraft(null);
                        onChange(e.target.value.toUpperCase() + value.slice(7));
                    }}
                    aria-label={`Pick ${label.toLowerCase()}`}
                    className="size-11 shrink-0 cursor-pointer border border-gray-300 bg-surface p-1"
                />
                <input
                    id={id}
                    value={draft ?? value}
                    onChange={(e) => {
                        setDraft(e.target.value.toUpperCase());
                        const hex = normalizeHex(e.target.value, allowAlpha);
                        if (hex) onChange(hex);
                    }}
                    onBlur={() => setDraft(null)}
                    placeholder="#000000"
                    spellCheck={false}
                    className="field font-mono uppercase"
                    maxLength={allowAlpha ? 9 : 7}
                />
            </div>
        </div>
    );
}

/** Where the ratio falls between 1:1 and 21:1, with the lines WCAG draws. */
function RatioScale({ ratio }: { ratio: number }) {
    // Logarithmic, so the three pass lines are not crowded into the first tenth.
    const at = (value: number) => `${((Math.log(value) / Math.log(21)) * 100).toFixed(2)}%`;
    return (
        <div aria-hidden="true" className="relative h-10 text-[0.9375rem]">
            <div className="absolute inset-x-0 top-2 h-0.5 bg-[#0a1a2a]" />
            {[3, 4.5, 7].map((line) => (
                <div key={line} className="absolute top-0 -translate-x-1/2 text-center" style={{ left: at(line) }}>
                    <span className="mx-auto block h-4 w-px bg-[#0a1a2a]" />
                    {line}
                </div>
            ))}
            <span
                className="absolute top-2 size-4 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-[#0a1a2a] bg-[#ffe08a]"
                style={{ left: at(ratio) }}
            />
        </div>
    );
}

export function ContrastCheckerTool() {
    const [foreground, setForeground] = useState('#1A1A2E');
    const [background, setBackground] = useState('#FFFFFF');
    const [copied, setCopied] = useState(false);

    const ratio = useMemo(() => paintedRatio(foreground, background), [foreground, background]);
    const wcagResults = useMemo(() => getWcagResults(ratio), [ratio]);
    const suggestions = useMemo(() => getSuggestions(foreground, background), [foreground, background]);

    const swapColors = () => {
        // A background has to be opaque.
        setForeground(background);
        setBackground(compositeOver(foreground, background));
    };

    const copyReport = async () => {
        const lines = [
            'WCAG Contrast Report',
            '====================',
            `Foreground: ${foreground}`,
            `Background: ${background}`,
            `Contrast Ratio: ${formatRatio(ratio)}:1`,
            '',
            ...wcagResults.map((r) => `${r.label} (${r.threshold}:1): ${r.pass ? 'PASS' : 'FAIL'}`),
        ];
        try {
            await navigator.clipboard.writeText(lines.join('\n'));
            setCopied(true);
            toast.success('Contrast report copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy report');
        }
    };

    const applySuggestion = (fg: string, bg: string) => {
        setForeground(fg);
        setBackground(bg);
        toast.success('Suggested colors applied');
    };

    return (
        <Worksheet
            aside={
                <Receipt
                    label="Contrast ratio"
                    value={`${formatRatio(ratio)}:1`}
                    rows={wcagResults.map((r) => ({
                        label: `${r.label}, ${r.threshold}:1`,
                        value: r.pass ? 'Pass' : 'Fail',
                    }))}
                >
                    <div className="space-y-3">
                        <RatioScale ratio={ratio} />
                        <button type="button" className="link-action" onClick={copyReport}>
                            {copied ? 'Copied' : 'Copy contrast report'}
                        </button>
                    </div>
                </Receipt>
            }
        >
            <div className="space-y-6">
                {/* The pair as it would be printed. */}
                <div
                    className="theme-fixed space-y-3 p-6 shadow-[0_8px_18px_var(--color-shade)] sm:p-8"
                    style={{ backgroundColor: background, color: foreground }}
                >
                    <p className="text-[1.75rem] leading-snug font-bold">Large heading text</p>
                    <p className="text-xl leading-snug font-semibold">Medium heading text</p>
                    <p className="text-base leading-relaxed">
                        Normal body text. The quick brown fox jumps over the lazy dog. This paragraph demonstrates how
                        your text will appear at regular size.
                    </p>
                    <p className="text-xs leading-normal">
                        Small text: captions, footnotes, and fine print appear at this size.
                    </p>
                </div>

                <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                    <ColorField
                        id="contrast-foreground"
                        label="Foreground (text) color"
                        value={foreground}
                        allowAlpha
                        onChange={setForeground}
                    />
                    <ColorField
                        id="contrast-background"
                        label="Background color"
                        value={background}
                        onChange={setBackground}
                    />
                    <button type="button" onClick={swapColors} className="link-action">
                        Swap colors
                    </button>
                </div>
                <p className="text-gray-600">8-digit HEX adds transparency, blended onto the background</p>

                {suggestions.length > 0 && (
                    <section className="space-y-3">
                        <h2 className="text-lg font-semibold text-ink">Suggested improvements</h2>
                        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                            {suggestions.map((suggestion) => (
                                <button
                                    key={suggestion.label}
                                    type="button"
                                    onClick={() => applySuggestion(suggestion.fg, suggestion.bg)}
                                    className="cursor-pointer text-left"
                                >
                                    <span
                                        className="theme-fixed block px-4 py-3 font-medium shadow-[0_4px_10px_var(--color-shade)]"
                                        style={{ backgroundColor: suggestion.bg, color: suggestion.fg }}
                                    >
                                        Sample text preview
                                    </span>
                                    <span className="link-action">{suggestion.label}</span>
                                    <span className="block font-mono text-[0.9375rem] text-gray-600">
                                        {suggestion.fg} on {suggestion.bg},{' '}
                                        {formatRatio(paintedRatio(suggestion.fg, suggestion.bg))}:1
                                    </span>
                                </button>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </Worksheet>
    );
}
