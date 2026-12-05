import { hslToRgb, hexToRgb, normalizeHex, rgbToHex, rgbToHsl } from '@/features/color-picker/lib/color-utils';
import type { Color } from '../types';

export const MIN_COLORS = 2;
export const MAX_COLORS = 10;

// Hue offsets from the anchor color; positions beyond the list cycle through it.
const HARMONY_HUES: Record<string, number[]> = {
    analogous: [0, -30, 30, -15, 15],
    monochromatic: [0],
    triadic: [0, 120, 240],
    complementary: [0, 180],
    'split-complementary': [0, 150, 210],
    shades: [0],
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function hslToHex(h: number, s: number, l: number): string {
    const { r, g, b } = hslToRgb(((h % 360) + 360) % 360, s, l);
    return rgbToHex(r, g, b);
}

/**
 * Generate a harmonious palette anchored on the first locked color (or a random one).
 * Locked colors keep their position.
 */
export function generatePalette(count: number = 5, existingPalette: Color[] = [], hMode: string = 'random'): Color[] {
    const anchor = existingPalette.find((c) => c.locked);
    let baseHsl = { h: Math.random() * 360, s: 40 + Math.random() * 40, l: 30 + Math.random() * 40 };
    if (anchor) {
        const { r, g, b } = hexToRgb(anchor.hex);
        baseHsl = rgbToHsl(r, g, b);
    }

    const harmonies = Object.keys(HARMONY_HUES);
    const harmony = hMode === 'random' ? harmonies[Math.floor(Math.random() * harmonies.length)] : hMode;
    const offsets = HARMONY_HUES[harmony] ?? [0];

    return Array.from({ length: count }, (_, i) => {
        if (existingPalette[i]?.locked) return existingPalette[i];

        const position = count > 1 ? i / (count - 1) : 0.5;
        const hue = baseHsl.h + offsets[i % offsets.length];
        let hex: string;
        if (harmony === 'shades') {
            hex = hslToHex(hue, baseHsl.s, 15 + 70 * position);
        } else if (harmony === 'monochromatic') {
            hex = hslToHex(hue, baseHsl.s * (1 - position / 2), 25 + 65 * position);
        } else {
            hex = hslToHex(
                hue,
                clamp(baseHsl.s + (Math.random() * 20 - 10), 0, 100),
                clamp(baseHsl.l + (Math.random() * 30 - 15), 10, 90),
            );
        }
        return { id: crypto.randomUUID(), hex, locked: false };
    });
}

/**
 * Grow or shrink a palette; shrinking drops unlocked colors first.
 */
export function resizePalette(palette: Color[], count: number, harmony: string): Color[] {
    if (count >= palette.length) {
        return [...palette, ...generatePalette(count, palette, harmony).slice(palette.length)];
    }
    const result = [...palette];
    for (let i = result.length - 1; i >= 0 && result.length > count; i--) {
        if (!result[i].locked) result.splice(i, 1);
    }
    return result.slice(0, count);
}

/**
 * Pull up to MAX_COLORS hex codes (with #) out of free text.
 */
export function parseHexList(text: string): string[] {
    return (text.match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/gi) ?? [])
        .map((match) => normalizeHex(match))
        .filter((hex) => hex !== null)
        .slice(0, MAX_COLORS);
}

export function toCssVariables(palette: Color[]): string {
    return `:root {\n${palette.map((c, i) => `  --color-${i + 1}: ${c.hex};`).join('\n')}\n}`;
}

/** Tailwind CSS v4 theme block: yields bg-palette-1, text-palette-2 and so on. */
export function toTailwindTheme(palette: Color[]): string {
    return `@theme {\n${palette.map((c, i) => `  --color-palette-${i + 1}: ${c.hex};`).join('\n')}\n}`;
}

export function toJson(palette: Color[]): string {
    return JSON.stringify(Object.fromEntries(palette.map((c, i) => [`color-${i + 1}`, c.hex])), null, 2);
}
