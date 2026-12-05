import { GOOGLE_FONTS_CSS_BASE } from '../constants';
import type { FontPair } from '../types';
import { previewFamily } from '../fonts';

// Weights each family publishes on Google Fonts; unlisted families have all four.
const DEFAULT_WEIGHTS = [400, 500, 600, 700];
const LIMITED_WEIGHTS: Record<string, number[]> = {
    'Archivo Black': [400],
    'DM Serif Display': [400],
    Lato: [400, 700],
};

const weightsOf = (font: string) => LIMITED_WEIGHTS[font] ?? DEFAULT_WEIGHTS;

/** Heaviest available weight, up to bold, so browsers never fake one. */
export function headingWeight(font: string): number {
    return Math.max(...weightsOf(font));
}

export function buildGoogleFontsUrl(fonts: string[]): string {
    const families = Array.from(new Set(fonts)).map(
        (f) => `family=${f.replace(/ /g, '+')}:wght@${weightsOf(f).join(';')}`,
    );
    return `${GOOGLE_FONTS_CSS_BASE}?${families.join('&')}&display=swap`;
}

const headingFallback = (pair: FontPair) =>
    pair.category.startsWith('serif') ? 'serif' : pair.category === 'mono-sans' ? 'monospace' : 'sans-serif';
const bodyFallback = (pair: FontPair) => (pair.category === 'serif-serif' ? 'serif' : 'sans-serif');

export function headingStack(pair: FontPair): string {
    return `'${pair.heading}', ${headingFallback(pair)}`;
}

export function bodyStack(pair: FontPair): string {
    return `'${pair.body}', ${bodyFallback(pair)}`;
}

/** Stacks for the on-page preview, which uses the self-hosted copies of the fonts. */
export const previewHeadingStack = (pair: FontPair) => `${previewFamily(pair.heading)}, ${headingFallback(pair)}`;
export const previewBodyStack = (pair: FontPair) => `${previewFamily(pair.body)}, ${bodyFallback(pair)}`;

export function getCSSSnippet(pair: FontPair): string {
    return `/* ${pair.name} */
@import url('${buildGoogleFontsUrl([pair.heading, pair.body])}');

h1, h2, h3, h4, h5, h6 {
  font-family: ${headingStack(pair)};
  font-weight: ${headingWeight(pair.heading)};
}

body {
  font-family: ${bodyStack(pair)};
}`;
}
