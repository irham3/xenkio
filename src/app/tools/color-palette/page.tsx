import type { Metadata } from 'next';
import ColorPaletteClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'Color Palette Generator',
    description: 'Generate harmonious color palettes for your designs instantly. Lock colors, copy HEX codes, and export to CSS or JSON. A free tool for designers and developers.',
    keywords: 'color palette generator, color scheme, color picker, hex code generator, design tools, css variables generator',
};

export default function ColorPalettePage() {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Color Palette Generator',
        applicationCategory: 'DesignApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: 'Generate harmonious color palettes, lock and edit colors, and export them as CSS variables, a Tailwind v4 theme or JSON.',
        featureList: [
            'Palettes of 2 to 10 colors',
            'Seven harmony modes',
            'Color locking and HEX editing',
            'Curated palette library',
            'CSS variables, Tailwind v4 and JSON export',
        ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
                <ColorPaletteClient />
            </div>
            <ToolGuide
                title="How does the Color Palette Generator build palettes?"
                summary="Color Palette Generator creates 2 to 10 colors from a harmony rule you choose, starting at random or from a locked color, and exports CSS, Tailwind v4 or JSON."
                questions={[
                    {
                        question: 'Can I start from my brand colors?',
                        answer: "Yes. In Seed box, pick a color or paste HEX codes with # and press Import colors. Added colors are locked; the first locked color anchors the others' hues.",
                    },
                    {
                        question: 'What does the Tailwind export look like?',
                        answer: 'It copies a Tailwind CSS v4 @theme block with variables --color-palette-1, --color-palette-2 and so on, giving classes such as bg-palette-1.',
                    },
                ]}
            />
        </>
    );
}
