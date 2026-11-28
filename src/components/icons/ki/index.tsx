import { calculatorGlyphs } from './calculators';
import { designGlyphs } from './design-tools';
import { developerGlyphs } from './developer-tools';
import { documentGlyphs } from './documents';
import { mediaImageGlyphs } from './media-images';
import type { Glyph } from './primitives';
import { securityGlyphs } from './security-privacy';
import { textGlyphs } from './text-utilities';
import { webSeoGlyphs } from './web-seo';

export const CATEGORY_COLORS: Record<string, string> = {
    documents: '#B83A2B',
    'media-images': '#0B7468',
    'developer-tools': '#1F4F8F',
    'security-privacy': '#9A5B00',
    'design-tools': '#A92E66',
    'text-utilities': '#45701A',
    'web-seo': '#7A4E32',
    calculators: '#4E5D70',
};

export const CATEGORY_TINTS: Record<string, string> = {
    documents: '#FBEDEB',
    'media-images': '#E6F2F0',
    'developer-tools': '#E9EFF7',
    'security-privacy': '#F6EFE2',
    'design-tools': '#F7EAF0',
    'text-utilities': '#EDF3E6',
    'web-seo': '#F3EDE9',
    calculators: '#EBEEF2',
};

export const GLYPHS: Record<string, Glyph> = {
    ...documentGlyphs,
    ...mediaImageGlyphs,
    ...developerGlyphs,
    ...securityGlyphs,
    ...designGlyphs,
    ...textGlyphs,
    ...webSeoGlyphs,
    ...calculatorGlyphs,
};

// Rounded square with one soft corner and the logo's 45-degree cut.
const TILE = 'M16 0H48V35L35 48H5Q0 48 0 43V16Q0 0 16 0Z';

type ToolIconProps = {
    slug: string;
    categoryId: string;
    size?: number;
    className?: string;
};

export function ToolIcon({ slug, categoryId, size = 48, className }: ToolIconProps) {
    const color = CATEGORY_COLORS[categoryId] ?? CATEGORY_COLORS.calculators;
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="-2 -2 52 52"
            width={size}
            height={size}
            className={className ? `shrink-0 ${className}` : 'shrink-0'}
            aria-hidden="true"
            data-tool-icon=""
            focusable="false"
        >
            <path d={TILE} fill={color} />
            {Object.hasOwn(GLYPHS, slug) && GLYPHS[slug](color)}
        </svg>
    );
}
