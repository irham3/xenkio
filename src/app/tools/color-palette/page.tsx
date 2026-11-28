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
                summary="Color Palette Generator creates sets of 2 to 10 colors from a harmony rule you choose, starting at random or from a locked color. You can edit HEX values, apply one of the curated palettes, then copy the result as CSS variables or a Tailwind v4 theme, or download it as a JSON file."
                steps={[
                    'Pick a harmony and set how many colors you want.',
                    'Press Generate, or hit the Space key, until a palette fits.',
                    'Lock the colors worth keeping and generate the rest again.',
                    'Export with the CSS, Tailwind or JSON button.',
                ]}
                questions={[
                    {
                        question: 'Which color harmonies are available?',
                        answer: 'The choices are Random, Analogous, Monochromatic, Triadic, Complementary, Split complementary and Shades. Triadic spaces hues 120 degrees apart and Complementary uses hues 180 degrees apart. Random picks one of the other six rules each time you generate.',
                    },
                    {
                        question: 'Can I start from my brand colors?',
                        answer: 'Yes. Open Seed box and add a color with the picker, or paste HEX codes that include the # sign and press Import colors. Added colors are locked, and the first locked color anchors the hues of the others.',
                    },
                    {
                        question: 'What does the Tailwind export look like?',
                        answer: 'It copies a Tailwind CSS v4 @theme block with variables named --color-palette-1, --color-palette-2 and so on. That gives you utility classes such as bg-palette-1 and text-palette-2. The CSS button copies plain custom properties inside :root.',
                    },
                ]}
            />
        </>
    );
}
