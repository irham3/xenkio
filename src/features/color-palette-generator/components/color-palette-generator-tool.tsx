'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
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
import { ArrowsClockwise, DownloadSimple, Copy, Sparkle, Info, X } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { RECOMMENDED_PALETTES } from '../constants';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Slider } from '@/components/ui/slider';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';

export function ColorPaletteGeneratorTool() {
    const [colors, setColors] = useState<Color[]>([]);
    const [sidebarFilter, setSidebarFilter] = useState<string>("all");
    const [harmony, setHarmony] = useState<string>("random");
    const [bulkText, setBulkText] = useState("");
    const colorCount = colors.length;

    // Random colors are generated after mount so the static HTML and the first render match.
    useEffect(() => {
        const timer = setTimeout(() => setColors(generatePalette(5)), 10);
        return () => clearTimeout(timer);
    }, []);

    const handleColorCountChange = (newCount: number) => {
        setColors(prev => resizePalette(prev, newCount, harmony));
    };

    const handleGenerate = useCallback(() => {
        setColors(prev => generatePalette(prev.length, prev, harmony));
    }, [harmony]);

    const toggleLock = useCallback((id: string) => {
        setColors(prev => prev.map(c => c.id === id ? { ...c, locked: !c.locked } : c));
    }, []);

    const handleColorUpdate = (id: string, newHex: string) => {
        setColors(prev => prev.map(c => c.id === id ? { ...c, hex: newHex, locked: true } : c));
    };

    const copyText = async (text: string, success: string) => {
        try {
            await navigator.clipboard.writeText(text);
            toast.success(success);
        } catch {
            toast.error("Could not copy to the clipboard");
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
        toast.success("JSON palette downloaded");
    };

    const applyRecommended = (paletteColors: string[]) => {
        setColors(paletteColors.map(hex => ({
            id: crypto.randomUUID(),
            hex: hex,
            locked: false
        })));
        toast.success("Palette applied");
    };

    // Fill the first unlocked slot, or append while there is room.
    const addSeed = useCallback((hex: string) => {
        setColors(prev => {
            const seed = { id: crypto.randomUUID(), hex, locked: true };
            const unlockedIdx = prev.findIndex(c => !c.locked);
            if (unlockedIdx !== -1) return prev.map((c, i) => i === unlockedIdx ? seed : c);
            return [...prev, seed].slice(0, MAX_COLORS);
        });
    }, []);

    // The native "change" event fires once per pick; React's onChange fires on every drag step.
    const seedInputRef = useCallback((input: HTMLInputElement | null) => {
        if (!input) return;
        const handleChange = () => addSeed(input.value.toUpperCase());
        input.addEventListener('change', handleChange);
        return () => input.removeEventListener('change', handleChange);
    }, [addSeed]);

    const importHexList = () => {
        const hexes = parseHexList(bulkText);
        if (hexes.length === 0) {
            toast.error("No HEX codes found. Include the # sign.");
            return;
        }
        setColors(prev => {
            const seeds = hexes.map(hex => ({ id: crypto.randomUUID(), hex, locked: true }));
            const fill = prev.filter(c => !c.locked).slice(0, Math.max(0, prev.length - seeds.length));
            const next = [...seeds, ...fill];
            return resizePalette(next, Math.max(prev.length, next.length), harmony);
        });
        setBulkText("");
    };

    const filteredRecommended = useMemo(() => {
        if (sidebarFilter === "all") return RECOMMENDED_PALETTES;
        const count = parseInt(sidebarFilter);
        return RECOMMENDED_PALETTES.filter(p => p.count === count);
    }, [sidebarFilter]);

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

    return (
        <div className="flex flex-col lg:flex-row gap-6 w-full max-w-7xl mx-auto items-stretch lg:h-175">
            {/* Main Editor Area */}
            <main className="flex-1 flex flex-col gap-4 min-w-0 h-full">
                {/* Header Controls */}
                <div className="bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row items-center gap-5 justify-between">
                    <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
                        <div className="flex items-center gap-2">
                            <Button
                                size="lg"
                                onClick={handleGenerate}
                                className="font-bold px-6 h-12 bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition-all active:scale-95 group shadow-lg shadow-primary/20"
                            >
                                <ArrowsClockwise className="w-4 h-4 mr-2 group-hover:rotate-180 transition-transform duration-500"  weight="duotone"/>
                                Generate
                            </Button>
                        </div>

                        <div className="h-10 w-px bg-gray-100 hidden md:block" />

                        <div className="flex-1 md:w-48 space-y-1">
                            <div className="flex items-center justify-between px-1">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Colors</span>
                                <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">{colorCount}</span>
                            </div>
                            <Slider
                                value={[colorCount]}
                                onValueChange={(val) => handleColorCountChange(val[0])}
                                min={MIN_COLORS}
                                max={MAX_COLORS}
                                step={1}
                                className="py-2"
                            />
                        </div>

                        <div className="h-10 w-px bg-gray-100 hidden md:block" />

                        <div className="flex-1 md:w-40 space-y-1">
                            <div className="flex items-center gap-1 px-1">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Harmony</span>
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <button type="button" aria-label="About harmony modes" className="cursor-help">
                                                <Info className="w-3 h-3 text-gray-400"  weight="duotone"/>
                                            </button>
                                        </TooltipTrigger>
                                        <TooltipContent side="top" className="max-w-xs text-xs">
                                            <p className="font-bold mb-1 border-b border-white/20 pb-1">Generator Mode</p>
                                            <ul className="space-y-1 opacity-90">
                                                <li>• <b>Manual input</b> auto-locks the color.</li>
                                                <li>• Locked colors act as <b>anchors</b> for matching.</li>
                                                <li>• <b>Harmony</b> determines how other colors are chosen.</li>
                                            </ul>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            </div>
                            <Select value={harmony} onValueChange={setHarmony}>
                                <SelectTrigger aria-label="Harmony" className="h-8 text-xs font-bold border-none shadow-none bg-gray-50 focus:ring-2 focus:ring-primary-500/20 rounded-lg">
                                    <SelectValue placeholder="Harmony" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="random">Random</SelectItem>
                                    <SelectItem value="analogous">Analogous</SelectItem>
                                    <SelectItem value="monochromatic">Monochromatic</SelectItem>
                                    <SelectItem value="triadic">Triadic</SelectItem>
                                    <SelectItem value="complementary">Complementary</SelectItem>
                                    <SelectItem value="split-complementary">Split-Comp</SelectItem>
                                    <SelectItem value="shades">Shades</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
                        <div className="h-6 w-px bg-gray-100 mx-1 hidden md:block" />

                        <Button variant="ghost" size="sm" onClick={() => copyText(toCssVariables(colors), "CSS variables copied to clipboard")} className="text-xs font-bold text-gray-500 hover:text-gray-900 px-3">
                            <Copy className="w-3.5 h-3.5 mr-2"  weight="duotone"/>
                            CSS
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => copyText(toTailwindTheme(colors), "Tailwind v4 theme copied to clipboard")} className="text-xs font-bold text-gray-500 hover:text-gray-900 px-3">
                            <Copy className="w-3.5 h-3.5 mr-2"  weight="duotone"/>
                            Tailwind
                        </Button>
                        <Button variant="ghost" size="sm" onClick={handleDownloadJson} className="text-xs font-bold text-gray-500 hover:text-gray-900 px-3">
                            <DownloadSimple className="w-3.5 h-3.5 mr-2"  weight="duotone"/>
                            JSON
                        </Button>
                    </div>
                </div>

                {/* Canvas Area */}
                <div className="flex-1 w-full relative bg-white rounded-3xl shadow-xl border-8 border-white overflow-hidden flex flex-col md:flex-row transition-all duration-700 shrink-0">
                    {colors.map((color) => (
                        <PaletteStrip
                            key={color.id}
                            color={color}
                            onToggleLock={toggleLock}
                            onChange={handleColorUpdate}
                        />
                    ))}
                </div>

                <div className="flex items-center justify-center gap-2 py-2">
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 border border-gray-200 text-[10px] font-bold text-gray-500 uppercase tracking-tighter">
                        <Info className="w-3 h-3"  weight="duotone"/>
                        Edit a HEX code or lock a color to keep it
                    </div>
                </div>
            </main>

            {/* Sidebar - Library & Seed (Right Side) */}
            <aside className="w-full lg:w-80 shrink-0 bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden h-full">
                {/* Sidebar Tabs */}
                <div className="p-2 border-b border-gray-100 flex items-center gap-1 bg-gray-50/30">
                    <button
                        onClick={() => setSidebarFilter("all")}
                        className={cn(
                            "flex-1 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all",
                            sidebarFilter !== "seed" ? "bg-white shadow-sm text-primary-600 border border-gray-100" : "text-gray-400 hover:text-gray-600"
                        )}
                    >
                        Library
                    </button>
                    <button
                        onClick={() => setSidebarFilter("seed")}
                        className={cn(
                            "flex-1 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all",
                            sidebarFilter === "seed" ? "bg-white shadow-sm text-primary-600 border border-gray-100" : "text-gray-400 hover:text-gray-600"
                        )}
                    >
                        Seed Box
                    </button>
                </div>

                {/* Sidebar Content */}
                {sidebarFilter !== "seed" ? (
                    <>
                        <div className="p-4 border-b border-gray-50 flex items-center justify-between">
                            <div className="flex items-center gap-2 font-bold text-gray-900 text-[10px] uppercase tracking-widest">
                                <Sparkle className="w-3 h-3 text-primary-500"  weight="duotone"/>
                                <span>Curated</span>
                            </div>
                            <Select value={sidebarFilter === "seed" ? "all" : sidebarFilter} onValueChange={setSidebarFilter}>
                                <SelectTrigger aria-label="Palette size" className="w-24 h-7 text-[10px] bg-white border-gray-200">
                                    <SelectValue placeholder="Size" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Sizes</SelectItem>
                                    <SelectItem value="3">3 Colors</SelectItem>
                                    <SelectItem value="4">4 Colors</SelectItem>
                                    <SelectItem value="5">5 Colors</SelectItem>
                                    <SelectItem value="6">6 Colors</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            {filteredRecommended.map((p, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => applyRecommended(p.colors)}
                                    className="group w-full flex flex-col gap-2 p-3 rounded-xl border border-gray-100 hover:border-primary-200 hover:bg-primary-50/30 transition-all duration-200 text-left"
                                >
                                    <div className="flex h-8 w-full rounded-md overflow-hidden shadow-sm">
                                        {p.colors.map((c, i) => (
                                            <div key={i} className="flex-1" style={{ backgroundColor: c }} />
                                        ))}
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-gray-700 text-[11px] truncate">{p.name}</span>
                                        <span className="text-[9px] text-gray-400 font-mono">{p.count}c</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </>
                ) : (
                    <div className="flex-1 p-5 flex flex-col gap-6 overflow-y-auto">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center">
                                        <Info className="w-3.5 h-3.5 text-primary-600"  weight="duotone"/>
                                    </div>
                                    <h3 className="text-xs font-black text-gray-900 uppercase tracking-widest">Seed Colors</h3>
                                </div>
                                <label className="cursor-pointer">
                                    <input
                                        ref={seedInputRef}
                                        type="color"
                                        className="sr-only peer"
                                        aria-label="Add a seed color"
                                    />
                                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-100 transition-colors border border-primary-100 shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500">
                                        <ArrowsClockwise className="w-3 h-3 rotate-45"  weight="duotone"/>
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Add Color</span>
                                    </div>
                                </label>
                            </div>

                            {/* List of currently locked colors as seeds */}
                            <div className="flex flex-wrap gap-2">
                                {colors.filter(c => c.locked).map(c => (
                                    <div key={c.id} className="group/seed relative flex items-center gap-2 p-1 pr-2 bg-gray-50 border border-gray-100 rounded-lg shadow-sm">
                                        <div className="w-4 h-4 rounded-md shadow-inner" style={{ backgroundColor: c.hex }} />
                                        <span className="text-[10px] font-mono font-bold text-gray-600 uppercase">{c.hex}</span>
                                        <button
                                            onClick={() => toggleLock(c.id)}
                                            aria-label={`Unlock ${c.hex}`}
                                            className="w-4 h-4 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all"
                                        >
                                            <X className="w-2.5 h-2.5" weight="bold" />
                                        </button>
                                    </div>
                                ))}
                                {colors.filter(c => c.locked).length === 0 && (
                                    <div className="w-full py-4 px-3 border border-dashed border-gray-200 rounded-xl text-center">
                                        <span className="text-[10px] text-gray-400 font-medium">No seed colors yet</span>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label htmlFor="bulk-hex-import" className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Bulk HEX Import</label>
                                <textarea
                                    id="bulk-hex-import"
                                    value={bulkText}
                                    placeholder="Paste HEX codes... e.g. #FF5500, #00A896"
                                    className="w-full h-24 p-3 text-xs font-mono bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none resize-none"
                                    onChange={(e) => setBulkText(e.target.value)}
                                />
                                <Button variant="outline" size="sm" className="w-full text-xs" onClick={importHexList} disabled={!bulkText.trim()}>
                                    Import colors
                                </Button>
                            </div>
                        </div>

                        <Button
                            className="w-full h-11 font-bold bg-primary-600 hover:bg-primary-700 text-white rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-95"
                            onClick={handleGenerate}
                        >
                            <Sparkle className="w-4 h-4 mr-2"  weight="duotone"/>
                            Match & Complete
                        </Button>

                        <div className="p-3 rounded-xl bg-orange-50 border border-orange-100 space-y-2">
                            <span className="text-[10px] font-black text-orange-700 uppercase tracking-widest block">Pro Tip</span>
                            <p className="text-[10px] text-orange-600 leading-tight">
                                Added colors are automatically <b>locked</b>. The generator will fill the gaps using the chosen Harmony.
                            </p>
                        </div>
                    </div>
                )}
            </aside>
        </div>
    );
}
