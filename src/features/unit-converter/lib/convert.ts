import type { Unit, ConversionResult } from '../types';

export function convertValue(
    value: number,
    fromUnit: Unit,
    toUnit: Unit
): number {
    if (fromUnit.id === toUnit.id) return value;

    // Handle temperature specially since it has non-linear conversions
    if (fromUnit.toBaseFn && toUnit.fromBase) {
        const result = toUnit.fromBase(fromUnit.toBaseFn(value));
        // Offsets cancel to about 1e-14 instead of 0 (for example -459.67 °F in kelvin).
        return Math.abs(result) < 1e-9 ? 0 : result;
    }

    // Standard linear conversion
    const baseValue = value * fromUnit.toBase;
    return baseValue / toUnit.toBase;
}

/** 12 significant digits hide binary noise; very large or small values use E notation. */
export function formatResult(value: number): ConversionResult {
    const rounded = Number(value.toPrecision(12)) || 0;
    const size = Math.abs(rounded);
    const formatted =
        size !== 0 && (size >= 1e15 || size < 1e-6)
            ? rounded.toExponential()
            : rounded.toLocaleString('en-US', { maximumSignificantDigits: 12 });

    return { value, formatted };
}

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
const THOUSANDS = /^[+-]?[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/;

/** Accepts 1500.5, 1,500.5, 1,5 (decimal comma) and 1.5e3. Anything else is null. */
export function parseInputValue(input: string): number | null {
    const compact = input.replace(/\s/g, '').replace('\u2212', '-');
    const normalized = THOUSANDS.test(compact)
        ? compact.replaceAll(',', '')
        : compact.replace(',', '.');
    if (!NUMBER.test(normalized)) return null;

    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
}
