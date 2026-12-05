'use client';

import { useState, useCallback } from 'react';
import type { ColorValue } from '../types';
import { DEFAULT_COLOR, MAX_RECENT_COLORS } from '../constants';
import { createColorValue, rgbToHex, hslToRgb } from '../lib/color-utils';

export function useColorPicker() {
    const [color, setColor] = useState<ColorValue>(DEFAULT_COLOR);
    const [recentColors, setRecentColors] = useState<string[]>([]);

    const updateFromHex = useCallback((hex: string) => {
        setColor(createColorValue(hex));
    }, []);

    const updateFromRgb = useCallback((r: number, g: number, b: number) => {
        setColor(createColorValue(rgbToHex(r, g, b)));
    }, []);

    // HSL stays as typed: re-deriving it from RGB loses the hue of grays, black and white.
    const updateFromHsl = useCallback((h: number, s: number, l: number) => {
        const rgb = hslToRgb(h, s, l);
        setColor({ hex: rgbToHex(rgb.r, rgb.g, rgb.b), rgb, hsl: { h, s, l } });
    }, []);

    const addToRecent = useCallback((hex: string) => {
        setRecentColors((prev) => {
            const filtered = prev.filter((c) => c !== hex);
            return [hex, ...filtered].slice(0, MAX_RECENT_COLORS);
        });
    }, []);

    const copyToClipboard = useCallback(async (text: string): Promise<boolean> => {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            return false;
        }
    }, []);

    return {
        color,
        recentColors,
        updateFromHex,
        updateFromRgb,
        updateFromHsl,
        addToRecent,
        copyToClipboard,
    };
}
