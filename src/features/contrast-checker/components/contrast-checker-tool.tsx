'use client';

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowsLeftRight, Copy, Check, Warning, CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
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
        <div className="space-y-2">
            <Label htmlFor={id} className="text-sm font-semibold text-ink">
                {label}
            </Label>
            <div className="flex gap-3 items-center">
                <div className="relative shrink-0">
                    <div
                        className="w-12 h-12 rounded-lg border-2 border-gray-200 overflow-hidden cursor-pointer focus-within:ring-2 focus-within:ring-gray-800"
                        style={{ backgroundColor: value }}
                    >
                        <input
                            type="color"
                            value={value.slice(0, 7)}
                            // The native picker has no alpha, so keep the current one.
                            onChange={(e) => {
                                setDraft(null);
                                onChange(e.target.value.toUpperCase() + value.slice(7));
                            }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            aria-label={`Pick ${label.toLowerCase()}`}
                        />
                    </div>
                </div>
                <Input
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
                    className="font-mono text-sm uppercase bg-gray-50 focus:bg-white"
                    maxLength={allowAlpha ? 9 : 7}
                />
            </div>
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
        <div className="w-full">
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-0">
                    {/* Left Panel: Color Inputs */}
                    <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-white">
                        <div className="space-y-6">
                            <div className="space-y-1">
                                <ColorField
                                    id="contrast-foreground"
                                    label="Foreground (text) color"
                                    value={foreground}
                                    allowAlpha
                                    onChange={setForeground}
                                />
                                <p className="text-xs text-gray-600">
                                    8-digit HEX adds transparency, blended onto the background
                                </p>
                            </div>

                            {/* Swap Button */}
                            <div className="flex justify-center">
                                <Button
                                    variant="outline"
                                    onClick={swapColors}
                                    className="gap-2 text-gray-600 hover:text-ink"
                                >
                                    <ArrowsLeftRight className="w-4 h-4" weight="duotone" />
                                    Swap colors
                                </Button>
                            </div>

                            <ColorField
                                id="contrast-background"
                                label="Background color"
                                value={background}
                                onChange={setBackground}
                            />

                            {/* Contrast Ratio */}
                            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-center space-y-2">
                                <p className="text-sm font-medium text-gray-600">Contrast ratio</p>
                                <p
                                    aria-live="polite"
                                    className={cn(
                                        'text-4xl font-semibold tracking-tight',
                                        ratio >= 7
                                            ? 'text-success-600'
                                            : ratio >= 4.5
                                              ? 'text-amber-600'
                                              : 'text-error-600',
                                    )}
                                >
                                    {formatRatio(ratio)}:1
                                </p>
                            </div>

                            {/* WCAG Results */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">WCAG 2.1 compliance</Label>
                                <div className="grid grid-cols-2 gap-2">
                                    {wcagResults.map((result) => (
                                        <div
                                            key={result.label}
                                            className={cn(
                                                'flex items-center gap-2 p-2.5 rounded-lg border text-sm',
                                                result.pass
                                                    ? 'bg-success-50 border-success-500/30 text-success-700'
                                                    : 'bg-error-50 border-error-500/30 text-red-700',
                                            )}
                                        >
                                            {result.pass ? (
                                                <CheckCircle className="w-4 h-4 shrink-0" weight="duotone" />
                                            ) : (
                                                <Warning className="w-4 h-4 shrink-0" weight="duotone" />
                                            )}
                                            <div className="min-w-0">
                                                <p className="font-medium text-xs leading-tight">{result.label}</p>
                                                <p className="text-xs opacity-75">
                                                    {result.threshold}:1 · {result.pass ? 'Pass' : 'Fail'}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Copy Report */}
                            <Button variant="outline" className="w-full gap-2" onClick={copyReport}>
                                {copied ? (
                                    <Check className="w-4 h-4" weight="duotone" />
                                ) : (
                                    <Copy className="w-4 h-4" weight="duotone" />
                                )}
                                {copied ? 'Copied' : 'Copy contrast report'}
                            </Button>
                        </div>
                    </div>

                    {/* Right Panel: Preview & Suggestions */}
                    <div className="p-5 lg:p-6 bg-gray-50/50 flex flex-col">
                        <div className="space-y-6">
                            {/* Preview Area */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Preview</Label>
                                <div
                                    className="rounded-xl border border-gray-200 p-6 space-y-4 min-h-50"
                                    style={{ backgroundColor: background }}
                                >
                                    <p
                                        style={{
                                            color: foreground,
                                            fontSize: '28px',
                                            fontWeight: 700,
                                            lineHeight: 1.3,
                                        }}
                                    >
                                        Large heading text
                                    </p>
                                    <p
                                        style={{
                                            color: foreground,
                                            fontSize: '20px',
                                            fontWeight: 600,
                                            lineHeight: 1.4,
                                        }}
                                    >
                                        Medium heading text
                                    </p>
                                    <p
                                        style={{
                                            color: foreground,
                                            fontSize: '16px',
                                            fontWeight: 400,
                                            lineHeight: 1.6,
                                        }}
                                    >
                                        Normal body text. The quick brown fox jumps over the lazy dog. This paragraph
                                        demonstrates how your text will appear at regular size.
                                    </p>
                                    <p
                                        style={{
                                            color: foreground,
                                            fontSize: '12px',
                                            fontWeight: 400,
                                            lineHeight: 1.5,
                                        }}
                                    >
                                        Small text: captions, footnotes, and fine print appear at this size.
                                    </p>
                                </div>
                            </div>

                            {/* Suggested Colors */}
                            {suggestions.length > 0 && (
                                <div className="space-y-3">
                                    <Label className="text-sm font-semibold text-ink">Suggested improvements</Label>
                                    <div className="space-y-2">
                                        {suggestions.map((suggestion) => {
                                            const sugRatio = paintedRatio(suggestion.fg, suggestion.bg);
                                            return (
                                                <button
                                                    key={suggestion.label}
                                                    onClick={() => applySuggestion(suggestion.fg, suggestion.bg)}
                                                    className="w-full text-left p-3 rounded-lg border border-gray-200 bg-white hover:border-gray-300 transition-colors group"
                                                >
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="text-xs font-medium text-gray-600">
                                                            {suggestion.label}
                                                        </span>
                                                        <span className="text-xs font-mono text-success-600">
                                                            {formatRatio(sugRatio)}:1
                                                        </span>
                                                    </div>
                                                    <div
                                                        className="rounded-md px-3 py-2 text-sm font-medium"
                                                        style={{ backgroundColor: suggestion.bg, color: suggestion.fg }}
                                                    >
                                                        Sample text preview
                                                    </div>
                                                    <p className="text-xs text-gray-600 mt-1.5 group-hover:text-gray-600 transition-colors">
                                                        FG {suggestion.fg} / BG {suggestion.bg}
                                                    </p>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
