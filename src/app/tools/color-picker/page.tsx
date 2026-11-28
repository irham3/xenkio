import { Metadata } from 'next';
import ColorPickerClient from './client';

export const metadata: Metadata = {
  title: 'Color Picker | HEX, RGB, HSL Converter Online Tool',
  description: 'Pick colors and convert between HEX, RGB, and HSL formats instantly. Free online color picker with preset colors, recent history, and easy copy functionality.',
  keywords: ['color picker', 'hex converter', 'rgb converter', 'hsl converter', 'color tool', 'color palette', 'web colors'],
  openGraph: {
    title: 'Color Picker | Free Online Color Converter Tool',
    description: 'Pick colors and convert between HEX, RGB, and HSL formats. Copy color values instantly.',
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

  },
};

export default function ColorPickerPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Color Picker",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Pick colors and convert between HEX, RGB, and HSL formats instantly.",
    "featureList": [
      "Pick colors from the screen or an image",
      "Convert formats",
      "HEX, RGB, HSL, OKLCH, HSV and CMYK",
      "History log"
    ]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <ColorPickerClient />
      </section>
    </div>
  );
}
