'use client';

import { useState, useEffect, useCallback, useId, useMemo } from 'react';
import { PaletteStrip } from './palette-strip';
import {
    MAX_COLORS,
    MIN_COLORS,
    generatePalette,
    parseHexList,
    resizePalette,
    toCssVariables,
    toJson,
    toTailwindTheme,
} from '../lib/utils';
import { Color } from '../types';
import { toast } from 'sonner';
import { RECOMMENDED_PALETTES } from '../constants';
import { Choices } from '@/components/tools/spread';
import { SliderRow } from '@/features/box-shadow/components/css-sheet';

const HARMONIES = [
    ['random', 'Random'],
    ['analogous', 'Analogous'],
    ['monochromatic', 'Monochromatic'],
    ['triadic', 'Triadic'],
    ['complementary', 'Complementary'],
    ['split-complementary', 'Split complementary'],
    ['shades', 'Shades'],
] as const;

const SIZES = ['all', '3', '4', '5', '6'].map((value) => ({
    value,
    label: value === 'all' ? 'All sizes' : `${value} colors`,
}));

export function ColorPaletteGeneratorTool() {
    const [colors, setColors] = useState<Color[]>([]);
    const [sizeFilter, setSizeFilter] = useState<string>('all');
    const [harmony, setHarmony] = useState<string>('random');
    const [bulkText, setBulkText] = useState('');
    const colorCount = colors.length;
    const sizeName = useId();

    // Random colors are generated after mount so the static HTML and the first render match.
    useEffect(() => {
        const timer = setTimeout(() => setColors(generatePalette(5)), 10);
        return () => clearTimeout(timer);
    }, []);

    const handleColorCountChange = (newCount: number) => {
        setColors((prev) => resizePalette(prev, newCount, harmony));
    };

    const handleGenerate = useCallback(() => {
        setColors((prev) => generatePalette(prev.length, prev, harmony));
    }, [harmony]);

    const toggleLock = useCallback((id: string) => {
        setColors((prev) => prev.map((c) => (c.id === id ? { ...c, locked: !c.locked } : c)));
    }, []);

    const handleColorUpdate = (id: string, newHex: string) => {
        setColors((prev) => prev.map((c) => (c.id === id ? { ...c, hex: newHex, locked: true } : c)));
    };

    const copyText = async (text: string, success: string) => {
        try {
            await navigator.clipboard.writeText(text);
            toast.success(success);
        } catch {
            toast.error('Could not copy to the clipboard');
        }
    };

    const handleDownloadJson = () => {
        const blob = new Blob([toJson(colors)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'palette.json';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success('JSON palette downloaded');
    };

    const applyRecommended = (paletteColors: string[]) => {
        setColors(
            paletteColors.map((hex) => ({
                id: crypto.randomUUID(),
                hex: hex,
                locked: false,
            })),
        );
        toast.success('Palette applied');
    };

    // Fill the first unlocked slot, or append while there is room.
    const addSeed = useCallback((hex: string) => {
        setColors((prev) => {
            const seed = { id: crypto.randomUUID(), hex, locked: true };
            const unlockedIdx = prev.findIndex((c) => !c.locked);
            if (unlockedIdx !== -1) return prev.map((c, i) => (i === unlockedIdx ? seed : c));
            return [...prev, seed].slice(0, MAX_COLORS);
        });
    }, []);

    // The native "change" event fires once per pick; React's onChange fires on every drag step.
    const seedInputRef = useCallback(
        (input: HTMLInputElement | null) => {
            if (!input) return;
            const handleChange = () => addSeed(input.value.toUpperCase());
            input.addEventListener('change', handleChange);
            return () => input.removeEventListener('change', handleChange);
        },
        [addSeed],
    );

    const importHexList = () => {
        const hexes = parseHexList(bulkText);
        if (hexes.length === 0) {
            toast.error('No HEX codes found. Include the # sign.');
            return;
        }
        setColors((prev) => {
            const seeds = hexes.map((hex) => ({ id: crypto.randomUUID(), hex, locked: true }));
            const fill = prev.filter((c) => !c.locked).slice(0, Math.max(0, prev.length - seeds.length));
            const next = [...seeds, ...fill];
            return resizePalette(next, Math.max(prev.length, next.length), harmony);
        });
        setBulkText('');
    };

    const filteredRecommended = useMemo(() => {
        if (sizeFilter === 'all') return RECOMMENDED_PALETTES;
        const count = parseInt(sizeFilter);
        return RECOMMENDED_PALETTES.filter((p) => p.count === count);
    }, [sizeFilter]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Only act on an unfocused page: Space belongs to focused buttons, sliders and menus.
            if (e.target !== document.body || e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.code === 'Space') {
                e.preventDefault();
                handleGenerate();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleGenerate]);

    if (colors.length === 0) return null;

    const lockedColors = colors.filter((c) => c.locked);

    return (
        <div className="space-y-8">
            {/* The palette as a fan of paint chips. */}
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-3">
                {colors.map((color) => (
                    <PaletteStrip key={color.id} color={color} onToggleLock={toggleLock} onChange={handleColorUpdate} />
                ))}
            </ul>

            <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                <button type="button" onClick={handleGenerate} className="btn-primary">
                    Generate
                </button>
                <div className="min-w-48 flex-1 sm:max-w-64">
                    <SliderRow
                        label="Colors"
                        shown={colorCount}
                        value={colorCount}
                        min={MIN_COLORS}
                        max={MAX_COLORS}
                        step={1}
                        onChange={handleColorCountChange}
                    />
                </div>
                <label className="space-y-1">
                    <span className="block text-ink">Harmony</span>
                    <select
                        value={harmony}
                        onChange={(e) => setHarmony(e.target.value)}
                        aria-label="Harmony"
                        className="field"
                    >
                        {HARMONIES.map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>
                <div className="flex flex-wrap gap-x-5">
                    <button
                        type="button"
                        onClick={() => copyText(toCssVariables(colors), 'CSS variables copied to clipboard')}
                        className="link-action"
                    >
                        Copy CSS
                    </button>
                    <button
                        type="button"
                        onClick={() => copyText(toTailwindTheme(colors), 'Tailwind v4 theme copied to clipboard')}
                        className="link-action"
                    >
                        Copy Tailwind
                    </button>
                    <button type="button" onClick={handleDownloadJson} className="link-action">
                        Download JSON
                    </button>
                </div>
            </div>
            <p className="text-gray-600">
                Editing a color locks it. Harmony picks the other colors around the locked ones. Press Space to generate
            </p>

            <section className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                <h2 className="text-lg font-semibold text-ink">Seed colors</h2>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    {lockedColors.map((c) => (
                        <span key={c.id} className="flex items-center gap-2">
                            <span className="size-6 rounded-full" style={{ backgroundColor: c.hex }} />
                            <span className="font-mono text-ink uppercase">{c.hex}</span>
                            <button
                                type="button"
                                onClick={() => toggleLock(c.id)}
                                aria-label={`Unlock ${c.hex}`}
                                className="link-action"
                            >
                                Unlock
                            </button>
                        </span>
                    ))}
                    {lockedColors.length === 0 && <span className="text-gray-600">No seed colors yet</span>}
                    <label className="link-action cursor-pointer has-focus-visible:outline-2">
                        <input ref={seedInputRef} type="color" className="sr-only" aria-label="Add a seed color" />
                        Add color
                    </label>
                </div>
                <div className="max-w-xl space-y-2">
                    <label htmlFor="bulk-hex-import" className="block text-ink">
                        Bulk HEX import
                    </label>
                    <textarea
                        id="bulk-hex-import"
                        value={bulkText}
                        placeholder="#FF5500, #00A896"
                        className="field h-20 resize-y font-mono"
                        onChange={(e) => setBulkText(e.target.value)}
                    />
                    <button type="button" className="btn-secondary" onClick={importHexList} disabled={!bulkText.trim()}>
                        Import colors
                    </button>
                </div>
            </section>

            <section className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                <h2 className="text-lg font-semibold text-ink">Curated palettes</h2>
                <Choices
                    legend="Palette size"
                    name={sizeName}
                    value={sizeFilter}
                    options={SIZES}
                    onChange={setSizeFilter}
                />
                <div className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-x-6 gap-y-4">
                    {filteredRecommended.map((p) => (
                        <button
                            key={p.name}
                            type="button"
                            onClick={() => applyRecommended(p.colors)}
                            className="group flex cursor-pointer flex-col items-start gap-1 text-left"
                        >
                            <span aria-hidden="true" className="flex h-10 w-full">
                                {p.colors.map((c, i) => (
                                    <span key={i} className="flex-1" style={{ backgroundColor: c }} />
                                ))}
                            </span>
                            <span className="link-action">{p.name}</span>
                        </button>
                    ))}
                </div>
            </section>
        </div>
    );
}
