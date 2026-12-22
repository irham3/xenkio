'use client';

import { useState, useEffect, useId, useMemo, useCallback } from 'react';
import { FONT_PAIRS, FONT_PAIR_CATEGORIES, PREVIEW_TEXT } from '../constants';
import { previewFamily } from '../fonts';
import { getCSSSnippet, headingWeight, previewBodyStack, previewHeadingStack } from '../lib/utils';
import { FontPair, FontPairCategory, PreviewLayout } from '../types';
import { toast } from 'sonner';
import { Choices } from '@/components/tools/spread';
import { SliderRow } from '@/features/box-shadow/components/css-sheet';

const headingStyle = (pair: FontPair) => ({
    fontFamily: previewHeadingStack(pair),
    fontWeight: headingWeight(pair.heading),
});

const LAYOUT_OPTIONS = [
    { value: 'card', label: 'Card' },
    { value: 'article', label: 'Article' },
    { value: 'hero', label: 'Hero' },
] as const;

export function FontPairingTool() {
    const [categoryFilter, setCategoryFilter] = useState<FontPairCategory | 'all'>('all');
    const [selectedPair, setSelectedPair] = useState<FontPair>(FONT_PAIRS[0]);
    const [previewLayout, setPreviewLayout] = useState<PreviewLayout>('card');
    const [fontSize, setFontSize] = useState(32);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const layoutName = useId();

    // Fetch every face once while online, so the service worker has it for offline use.
    useEffect(() => {
        for (const font of new Set(FONT_PAIRS.flatMap((p) => [p.heading, p.body]))) {
            void document.fonts.load(`16px ${previewFamily(font)}`).catch(() => undefined);
        }
    }, []);

    const filteredPairs = useMemo(() => {
        if (categoryFilter === 'all') return FONT_PAIRS;
        return FONT_PAIRS.filter((p) => p.category === categoryFilter);
    }, [categoryFilter]);

    const handleCopyCSS = useCallback(async (pair: FontPair) => {
        try {
            await navigator.clipboard.writeText(getCSSSnippet(pair));
            setCopiedId(pair.id);
            toast.success('CSS snippet copied to clipboard');
            setTimeout(() => setCopiedId(null), 2000);
        } catch {
            toast.error('Could not copy to the clipboard');
        }
    }, []);

    const handleRandomPair = useCallback(() => {
        const pool = filteredPairs.filter((p) => p.id !== selectedPair.id);
        if (pool.length > 0) setSelectedPair(pool[Math.floor(Math.random() * pool.length)]);
    }, [filteredPairs, selectedPair]);

    const bodyFont = previewBodyStack(selectedPair);
    const bodySize = (factor: number) => ({ fontFamily: bodyFont, fontSize: `${Math.max(16, fontSize * factor)}px` });
    const headingSize = (size: number) => ({ ...headingStyle(selectedPair), fontSize: `${size}px` });

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                <Choices
                    legend="Layout"
                    name={layoutName}
                    value={previewLayout}
                    options={LAYOUT_OPTIONS}
                    onChange={setPreviewLayout}
                />
                <div className="min-w-48 flex-1 sm:max-w-64">
                    <SliderRow
                        label="Size"
                        aria-label="Heading size"
                        shown={`${fontSize}px`}
                        value={fontSize}
                        min={20}
                        max={64}
                        step={2}
                        onChange={setFontSize}
                    />
                </div>
                <button type="button" onClick={handleRandomPair} className="btn-secondary">
                    Random pair
                </button>
                <button type="button" onClick={() => handleCopyCSS(selectedPair)} className="btn-primary">
                    {copiedId === selectedPair.id ? 'Copied' : `Copy CSS for ${selectedPair.name}`}
                </button>
            </div>

            {/* The specimen: the two faces set as they would be used. */}
            <div className="theme-fixed flex min-h-104 flex-col justify-center bg-[#fffdf6] px-6 py-10 text-[#0a1a2a] shadow-[0_10px_22px_var(--color-shade)] sm:px-12">
                {previewLayout === 'card' && (
                    <div className="max-w-2xl space-y-5">
                        <h2 className="leading-tight font-semibold" style={headingSize(fontSize * 1.25)}>
                            {PREVIEW_TEXT.heading}
                        </h2>
                        <p className="leading-relaxed" style={bodySize(0.5)}>
                            {PREVIEW_TEXT.body}
                        </p>
                    </div>
                )}

                {previewLayout === 'article' && (
                    <div className="max-w-2xl space-y-5">
                        <h2 className="leading-tight font-semibold" style={headingSize(fontSize)}>
                            {PREVIEW_TEXT.heading}
                        </h2>
                        <p className="font-medium" style={bodySize(0.5)}>
                            {PREVIEW_TEXT.subheading}
                        </p>
                        <p className="leading-loose" style={bodySize(0.42)}>
                            {PREVIEW_TEXT.body}
                        </p>
                        <h3 className="font-semibold" style={headingSize(Math.max(18, fontSize * 0.6))}>
                            Section heading example
                        </h3>
                        <p className="leading-loose" style={bodySize(0.42)}>
                            {PREVIEW_TEXT.short}
                        </p>
                    </div>
                )}

                {previewLayout === 'hero' && (
                    <div className="mx-auto max-w-3xl space-y-5 text-center">
                        <h2 className="leading-tight font-semibold" style={headingSize(fontSize * 1.4)}>
                            {PREVIEW_TEXT.heading}
                        </h2>
                        <p className="mx-auto max-w-lg leading-relaxed" style={bodySize(0.55)}>
                            {PREVIEW_TEXT.subheading}
                        </p>
                        <div
                            className="flex flex-wrap items-center justify-center gap-6 pt-2"
                            style={{ fontFamily: bodyFont }}
                        >
                            <span className="rounded-full bg-[#0a1a2a] px-6 py-3 font-semibold text-white">
                                Get started
                            </span>
                            <span className="font-semibold underline underline-offset-4">Learn more</span>
                        </div>
                    </div>
                )}
            </div>

            <div className="space-y-1">
                <p className="font-semibold text-ink">
                    {selectedPair.heading} + {selectedPair.body}
                </p>
                <p className="text-gray-600">{selectedPair.description}</p>
                <p className="text-gray-600">
                    Previews use fonts bundled with this site and work offline. The copied CSS imports from Google Fonts
                </p>
            </div>

            <section className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold text-ink">Font pairs</h2>
                    <select
                        value={categoryFilter}
                        onChange={(e) =>
                            setCategoryFilter(FONT_PAIR_CATEGORIES.find((c) => c.id === e.target.value)?.id ?? 'all')
                        }
                        aria-label="Category"
                        className="field w-auto"
                    >
                        <option value="all">All categories</option>
                        {FONT_PAIR_CATEGORIES.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="grid gap-x-8 sm:grid-cols-2 min-[54rem]:grid-cols-3">
                    {filteredPairs.map((pair) => (
                        <button
                            key={pair.id}
                            type="button"
                            onClick={() => setSelectedPair(pair)}
                            aria-pressed={selectedPair.id === pair.id}
                            className="min-w-0 cursor-pointer border-b border-dashed border-gray-300 py-3 text-left"
                        >
                            <span className="block truncate text-2xl text-ink" style={headingStyle(pair)}>
                                {pair.heading}
                            </span>
                            <span
                                className="block truncate text-gray-600"
                                style={{ fontFamily: previewBodyStack(pair) }}
                            >
                                {pair.body}
                            </span>
                            <span
                                className={
                                    selectedPair.id === pair.id
                                        ? 'font-semibold text-ink underline underline-offset-4'
                                        : 'text-[0.9375rem] text-gray-600'
                                }
                            >
                                {pair.name}, {FONT_PAIR_CATEGORIES.find((c) => c.id === pair.category)?.label}
                            </span>
                        </button>
                    ))}
                </div>
            </section>
        </div>
    );
}
