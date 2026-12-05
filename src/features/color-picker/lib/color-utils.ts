import type { ColorValue, Hsl, Rgb } from '../types';

export interface Rgba extends Rgb {
    a: number;
}

/** Parses #RGB, #RGBA, #RRGGBB and #RRGGBBAA (the # is optional). */
export function parseHex(input: string): Rgba | null {
    const raw = input.trim().replace(/^#/, '');
    if (!/^(?:[a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/i.test(raw)) return null;
    const full = raw.length <= 4 ? raw.replace(/./g, '$&$&') : raw;
    const byte = (i: number) => parseInt(full.slice(i, i + 2), 16);
    return { r: byte(0), g: byte(2), b: byte(4), a: full.length === 8 ? byte(6) / 255 : 1 };
}

/** Canonical #RRGGBB (or #RRGGBBAA when alpha is allowed), null for anything else. */
export function normalizeHex(input: string, allowAlpha = false): string | null {
    const color = parseHex(input);
    if (!color || (!allowAlpha && color.a < 1)) return null;
    const alpha = color.a < 1 ? rgbToHex(color.a * 255, 0, 0).slice(1, 3) : '';
    return rgbToHex(color.r, color.g, color.b) + alpha;
}

/** For already validated input; invalid input yields black. */
export function hexToRgb(hex: string): Rgb {
    const { r, g, b } = parseHex(hex) ?? { r: 0, g: 0, b: 0 };
    return { r, g, b };
}

export function rgbToHex(r: number, g: number, b: number): string {
    return (
        '#' +
        [r, g, b]
            .map((x) =>
                Math.max(0, Math.min(255, Math.round(x)))
                    .toString(16)
                    .padStart(2, '0'),
            )
            .join('')
            .toUpperCase()
    );
}

function hueOf(r: number, g: number, b: number, max: number, delta: number): number {
    if (delta === 0) return 0;
    if (max === r) return (((g - b) / delta + 6) % 6) * 60;
    if (max === g) return ((b - r) / delta + 2) * 60;
    return ((r - g) / delta + 4) * 60;
}

/** Unrounded: h in [0, 360), s and l in [0, 100]. */
export function rgbToHsl(r: number, g: number, b: number): Hsl {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    const l = (max + min) / 2;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    return { h: hueOf(r, g, b, max, d), s: Math.min(1, s) * 100, l: l * 100 };
}

export function hslToRgb(h: number, s: number, l: number): Rgb {
    const light = l / 100;
    const a = (s / 100) * Math.min(light, 1 - light);
    const channel = (n: number) => {
        const k = (((n + h / 30) % 12) + 12) % 12;
        return Math.round(255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    };
    return { r: channel(0), g: channel(8), b: channel(4) };
}

export function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    return { h: hueOf(r, g, b, max, d), s: max === 0 ? 0 : (d / max) * 100, v: (max / 255) * 100 };
}

/** Device-independent (no ICC profile) CMYK, in percent. */
export function rgbToCmyk(r: number, g: number, b: number): { c: number; m: number; y: number; k: number } {
    const max = Math.max(r, g, b);
    const ink = (x: number) => (max === 0 ? 0 : ((max - x) / max) * 100);
    return { c: ink(r), m: ink(g), y: ink(b), k: (1 - max / 255) * 100 };
}

/** sRGB transfer function; input 0-255, output linear 0-1. */
export function srgbToLinear(channel: number): number {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function rgbToOklch(r: number, g: number, b: number): { l: number; c: number; h: number } {
    const lr = srgbToLinear(r);
    const lg = srgbToLinear(g);
    const lb = srgbToLinear(b);
    const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
    const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const bAxis = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const chroma = Math.hypot(a, bAxis);
    // Hue is noise for neutrals.
    const hue = chroma < 0.0002 ? 0 : ((Math.atan2(bAxis, a) * 180) / Math.PI + 360) % 360;
    return { l: lightness, c: chroma, h: hue };
}

/** WCAG 2.x relative luminance of an opaque color. */
export function relativeLuminance(hex: string): number {
    const { r, g, b } = hexToRgb(hex);
    return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
    const a = relativeLuminance(hexA);
    const b = relativeLuminance(hexB);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Truncates, so a failing 4.4996 never reads as 4.50. */
export function formatRatio(ratio: number): string {
    return (Math.floor(ratio * 100 + 1e-9) / 100).toFixed(2);
}

export function getContrastColor(hex: string): 'black' | 'white' {
    return contrastRatio(hex, '#000000') >= contrastRatio(hex, '#FFFFFF') ? 'black' : 'white';
}

/** What a browser paints when a translucent color sits on an opaque one. */
export function compositeOver(foreground: string, background: string): string {
    const fg = parseHex(foreground) ?? { r: 0, g: 0, b: 0, a: 1 };
    const bg = hexToRgb(background);
    const mix = (top: number, bottom: number) => top * fg.a + bottom * (1 - fg.a);
    return rgbToHex(mix(fg.r, bg.r), mix(fg.g, bg.g), mix(fg.b, bg.b));
}

/** Closest lightness change (same hue and saturation) that satisfies `passes`. */
export function nearestPassing(hex: string, passes: (candidate: string) => boolean): string | null {
    const { r, g, b } = hexToRgb(hex);
    const { h, s, l } = rgbToHsl(r, g, b);
    for (let step = 0; step <= 1000; step++) {
        for (const lightness of [l - step / 10, l + step / 10]) {
            const rgb = hslToRgb(h, s, Math.max(0, Math.min(100, lightness)));
            const candidate = rgbToHex(rgb.r, rgb.g, rgb.b);
            if (passes(candidate)) return candidate;
        }
    }
    return null;
}

const oneDecimal = (value: number) => Math.round(value * 10) / 10;

export function createColorValue(hex: string): ColorValue {
    const rgb = hexToRgb(hex);
    const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
    return {
        hex: rgbToHex(rgb.r, rgb.g, rgb.b),
        rgb,
        // One decimal keeps the copied hsl() within a rounding step of the hex.
        hsl: { h: oneDecimal(h) % 360, s: oneDecimal(s), l: oneDecimal(l) },
    };
}
