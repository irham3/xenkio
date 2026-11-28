import type { Metadata } from 'next';
import ColorPaletteClient from './client';

export const metadata: Metadata = {
    title: 'Color Palette Generator',
    description: 'Generate harmonious color palettes for your designs instantly. Lock colors, copy HEX codes, and export to CSS or JSON. A free tool for designers and developers.',
    keywords: 'color palette generator, color scheme, color picker, hex code generator, design tools, css variables generator',
    openGraph: {
        title: 'Color Palette Generator | Xenkio Tools',
        description: 'Generate harmonious color palettes for your designs instantly.',
        type: 'website',
      images: [
        {
          url: '/og-image.jpg',
          width: 1200,
          height: 630,
          alt: 'Xenkio | Free Browser-Based Tools',
          type: 'image/jpeg',
        },
      ],

    }
};

export default function ColorPalettePage() {
    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <ColorPaletteClient />
        </div>
    );
}
