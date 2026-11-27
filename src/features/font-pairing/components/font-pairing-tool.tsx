'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { FONT_PAIRS, FONT_PAIR_CATEGORIES, PREVIEW_TEXT } from '../constants';
import { bodyStack, buildGoogleFontsUrl, getCSSSnippet, headingStack, headingWeight } from '../lib/utils';
import { FontPair, FontPairCategory, PreviewLayout } from '../types';
import { Copy, Check, Shuffle, TextT, Layout, FileText, Columns } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';

const ALL_FONTS = FONT_PAIRS.flatMap(p => [p.heading, p.body]);

const headingStyle = (pair: FontPair) => ({ fontFamily: headingStack(pair), fontWeight: headingWeight(pair.heading) });

const LAYOUT_OPTIONS: { value: PreviewLayout; label: string; icon: React.ReactNode }[] = [
    { value: 'card', label: 'Card', icon: <Layout className="w-3.5 h-3.5"  weight="duotone"/> },
    { value: 'article', label: 'Article', icon: <FileText className="w-3.5 h-3.5"  weight="duotone"/> },
    { value: 'hero', label: 'Hero', icon: <Columns className="w-3.5 h-3.5"  weight="duotone"/> },
];

export function FontPairingTool() {
    const [categoryFilter, setCategoryFilter] = useState<FontPairCategory | 'all'>('all');
    const [selectedPair, setSelectedPair] = useState<FontPair>(FONT_PAIRS[0]);
    const [previewLayout, setPreviewLayout] = useState<PreviewLayout>('card');
    const [fontSize, setFontSize] = useState(32);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [fontsFailed, setFontsFailed] = useState(false);

    // Load all Google Fonts
    useEffect(() => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = buildGoogleFontsUrl(ALL_FONTS);
        link.onload = () => setFontsFailed(false);
        link.onerror = () => setFontsFailed(true);
        document.head.appendChild(link);
        return () => {
            link.onload = null;
            link.onerror = null;
            link.remove();
        };
    }, []);

    const filteredPairs = useMemo(() => {
        if (categoryFilter === 'all') return FONT_PAIRS;
        return FONT_PAIRS.filter(p => p.category === categoryFilter);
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
        const pool = filteredPairs.filter(p => p.id !== selectedPair.id);
        if (pool.length > 0) setSelectedPair(pool[Math.floor(Math.random() * pool.length)]);
    }, [filteredPairs, selectedPair]);

    return (
        <div className="flex flex-col lg:flex-row gap-6 w-full max-w-7xl mx-auto items-stretch lg:min-h-175">
            {/* Main Preview Area */}
            <main className="flex-1 flex flex-col gap-4 min-w-0">
                {/* Header Controls */}
                <div className="bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row items-center gap-4 justify-between">
                    <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
                        <Button
                            size="lg"
                            onClick={handleRandomPair}
                            className="font-bold px-6 h-12 bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition-all active:scale-95 group shadow-lg shadow-primary/20"
                        >
                            <Shuffle className="w-4 h-4 mr-2 group-hover:rotate-180 transition-transform duration-500"  weight="duotone"/>
                            Random Pair
                        </Button>

                        <div className="h-10 w-px bg-gray-100 hidden md:block" />

                        {/* Layout switcher */}
                        <div className="flex items-center gap-1 bg-gray-50 rounded-lg p-1">
                            {LAYOUT_OPTIONS.map(opt => (
                                <button
                                    key={opt.value}
                                    onClick={() => setPreviewLayout(opt.value)}
                                    aria-label={`${opt.label} layout`}
                                    aria-pressed={previewLayout === opt.value}
                                    className={cn(
                                        "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all",
                                        previewLayout === opt.value
                                            ? "bg-white shadow-sm text-primary-600 border border-gray-100"
                                            : "text-gray-400 hover:text-gray-600"
                                    )}
                                >
                                    {opt.icon}
                                    <span className="hidden sm:inline">{opt.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center gap-4 w-full md:w-auto">
                        <div className="flex-1 md:w-40 space-y-1">
                            <div className="flex items-center justify-between px-1">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Size</span>
                                <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">{fontSize}px</span>
                            </div>
                            <Slider
                                value={[fontSize]}
                                onValueChange={(val) => setFontSize(val[0])}
                                min={20}
                                max={64}
                                step={2}
                                className="py-2"
                            />
                        </div>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopyCSS(selectedPair)}
                            className="text-xs font-bold text-gray-500 hover:text-gray-900 px-3"
                        >
                            {copiedId === selectedPair.id ? (
                                <Check className="w-3.5 h-3.5 mr-2 text-green-500"  weight="duotone"/>
                            ) : (
                                <Copy className="w-3.5 h-3.5 mr-2"  weight="duotone"/>
                            )}
                            CSS
                        </Button>
                    </div>
                </div>

                {/* Preview Canvas */}
                <div className="flex-1 w-full bg-white rounded-3xl shadow-xl border-8 border-white overflow-hidden p-8 md:p-12 flex flex-col justify-center">
                    {previewLayout === 'card' && (
                        <div className="max-w-xl mx-auto w-full space-y-6">
                            <div className="space-y-2">
                                <span className="text-[10px] font-black text-primary-600 uppercase tracking-[0.2em]"
                                    style={{ fontFamily: bodyStack(selectedPair) }}>
                                    {selectedPair.name}
                                </span>
                                <h2
                                    className="text-gray-900 font-bold leading-tight"
                                    style={{
                                        ...headingStyle(selectedPair),
                                        fontSize: `${fontSize}px`,
                                    }}
                                >
                                    {PREVIEW_TEXT.heading}
                                </h2>
                            </div>
                            <p
                                className="text-gray-500 leading-relaxed"
                                style={{
                                    fontFamily: bodyStack(selectedPair),
                                    fontSize: `${Math.max(14, fontSize * 0.45)}px`,
                                }}
                            >
                                {PREVIEW_TEXT.body}
                            </p>
                            <div className="pt-4 border-t border-gray-100 flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                                    <TextT className="w-4 h-4 text-primary-600"  weight="duotone"/>
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-gray-700"
                                        style={headingStyle(selectedPair)}>
                                        {selectedPair.heading}
                                    </p>
                                    <p className="text-[10px] text-gray-400"
                                        style={{ fontFamily: bodyStack(selectedPair) }}>
                                        paired with {selectedPair.body}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {previewLayout === 'article' && (
                        <div className="max-w-2xl mx-auto w-full space-y-6">
                            <div className="space-y-4">
                                <span className="text-[10px] font-black text-primary-600 uppercase tracking-[0.2em]"
                                    style={{ fontFamily: bodyStack(selectedPair) }}>
                                    Article Preview
                                </span>
                                <h2
                                    className="text-gray-900 font-bold leading-tight"
                                    style={{
                                        ...headingStyle(selectedPair),
                                        fontSize: `${fontSize}px`,
                                    }}
                                >
                                    {PREVIEW_TEXT.heading}
                                </h2>
                                <p
                                    className="text-gray-400 font-medium"
                                    style={{
                                        fontFamily: bodyStack(selectedPair),
                                        fontSize: `${Math.max(14, fontSize * 0.45)}px`,
                                    }}
                                >
                                    {PREVIEW_TEXT.subheading}
                                </p>
                            </div>
                            <div className="h-px bg-gray-100" />
                            <p
                                className="text-gray-600 leading-relaxed"
                                style={{
                                    fontFamily: bodyStack(selectedPair),
                                    fontSize: `${Math.max(14, fontSize * 0.42)}px`,
                                    lineHeight: '1.8',
                                }}
                            >
                                {PREVIEW_TEXT.body}
                            </p>
                            <h3
                                className="text-gray-800 font-bold"
                                style={{
                                    ...headingStyle(selectedPair),
                                    fontSize: `${Math.max(18, fontSize * 0.6)}px`,
                                }}
                            >
                                Section Heading Example
                            </h3>
                            <p
                                className="text-gray-600 leading-relaxed"
                                style={{
                                    fontFamily: bodyStack(selectedPair),
                                    fontSize: `${Math.max(14, fontSize * 0.42)}px`,
                                    lineHeight: '1.8',
                                }}
                            >
                                {PREVIEW_TEXT.short}
                            </p>
                        </div>
                    )}

                    {previewLayout === 'hero' && (
                        <div className="text-center max-w-3xl mx-auto w-full space-y-6">
                            <span className="text-[10px] font-black text-primary-600 uppercase tracking-[0.3em]"
                                style={{ fontFamily: bodyStack(selectedPair) }}>
                                Hero Preview
                            </span>
                            <h2
                                className="text-gray-900 font-bold leading-tight"
                                style={{
                                    ...headingStyle(selectedPair),
                                    fontSize: `${fontSize * 1.2}px`,
                                }}
                            >
                                {PREVIEW_TEXT.heading}
                            </h2>
                            <p
                                className="text-gray-500 max-w-lg mx-auto leading-relaxed"
                                style={{
                                    fontFamily: bodyStack(selectedPair),
                                    fontSize: `${Math.max(14, fontSize * 0.5)}px`,
                                }}
                            >
                                {PREVIEW_TEXT.subheading}
                            </p>
                            <div className="flex items-center justify-center gap-3 pt-2">
                                <div
                                    className="px-6 py-3 bg-gray-900 text-white rounded-xl font-bold text-sm"
                                    style={{ fontFamily: bodyStack(selectedPair) }}
                                >
                                    Get Started
                                </div>
                                <div
                                    className="px-6 py-3 border border-gray-200 text-gray-700 rounded-xl font-bold text-sm"
                                    style={{ fontFamily: bodyStack(selectedPair) }}
                                >
                                    Learn More
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <p className="text-xs text-gray-500 text-center">
                    Previews load fonts from Google Fonts (fonts.googleapis.com and fonts.gstatic.com), so Google receives your IP address. The copied CSS imports from the same host.
                </p>
                {fontsFailed && (
                    <p role="alert" className="text-xs text-red-700 text-center">
                        Google Fonts could not be loaded. Previews are showing fallback fonts; check your connection or content blocker.
                    </p>
                )}

                {/* Font Info Bar */}
                <div className="flex items-center justify-center gap-2 py-2">
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 border border-gray-200 text-[10px] font-bold text-gray-500 uppercase tracking-tighter">
                        <TextT className="w-3 h-3"  weight="duotone"/>
                        {selectedPair.heading} + {selectedPair.body}
                    </div>
                </div>
            </main>

            {/* Sidebar - Font Pair Library */}
            <aside className="w-full lg:w-80 shrink-0 bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden lg:h-175">
                {/* Category Filter */}
                <div className="p-4 border-b border-gray-100 space-y-3">
                    <div className="flex items-center gap-2 font-bold text-gray-900 text-[10px] uppercase tracking-widest">
                        <TextT className="w-3 h-3 text-primary-500"  weight="duotone"/>
                        <span>Font Pairs</span>
                    </div>
                    <Select
                        value={categoryFilter}
                        onValueChange={(val) => setCategoryFilter(FONT_PAIR_CATEGORIES.find(c => c.id === val)?.id ?? 'all')}
                    >
                        <SelectTrigger aria-label="Category" className="h-8 text-xs font-bold border-gray-200 bg-gray-50 focus:ring-2 focus:ring-primary-500/20 rounded-lg">
                            <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Categories</SelectItem>
                            {FONT_PAIR_CATEGORIES.map(cat => (
                                <SelectItem key={cat.id} value={cat.id}>{cat.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* Font Pair List */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {filteredPairs.map(pair => (
                        <button
                            key={pair.id}
                            onClick={() => setSelectedPair(pair)}
                            aria-pressed={selectedPair.id === pair.id}
                            className={cn(
                                "group w-full flex flex-col gap-2 p-3 rounded-xl border transition-all duration-200 text-left",
                                selectedPair.id === pair.id
                                    ? "border-primary-300 bg-primary-50/50 shadow-sm"
                                    : "border-gray-100 hover:border-primary-200 hover:bg-primary-50/30"
                            )}
                        >
                            {/* Font preview strip */}
                            <div className="w-full rounded-lg overflow-hidden bg-gray-50 p-3 space-y-1">
                                <p
                                    className="text-gray-900 font-bold text-sm truncate"
                                    style={headingStyle(pair)}
                                >
                                    {pair.heading}
                                </p>
                                <p
                                    className="text-gray-500 text-xs truncate"
                                    style={{ fontFamily: bodyStack(pair) }}
                                >
                                    {pair.body}
                                </p>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-gray-700 text-[11px] truncate">{pair.name}</span>
                                <span className="text-[9px] text-gray-400 font-mono">{FONT_PAIR_CATEGORIES.find(c => c.id === pair.category)?.label}</span>
                            </div>
                        </button>
                    ))}
                </div>

                {/* Copy CSS */}
                <div className="p-4 border-t border-gray-100">
                    <Button
                        className="w-full h-11 font-bold bg-primary-600 hover:bg-primary-700 text-white rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-95"
                        onClick={() => handleCopyCSS(selectedPair)}
                    >
                        {copiedId === selectedPair.id ? (
                            <Check className="w-4 h-4 mr-2"  weight="duotone"/>
                        ) : (
                            <Copy className="w-4 h-4 mr-2"  weight="duotone"/>
                        )}
                        Copy CSS for {selectedPair.name}
                    </Button>
                    <div className="mt-3 p-3 rounded-xl bg-orange-50 border border-orange-100 space-y-2">
                        <span className="text-[10px] font-black text-orange-700 uppercase tracking-widest block">Pro Tip</span>
                        <p className="text-[10px] text-orange-600 leading-tight">
                            {selectedPair.description}
                        </p>
                    </div>
                </div>
            </aside>
        </div>
    );
}
