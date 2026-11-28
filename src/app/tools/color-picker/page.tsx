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

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">Color format conversion</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">HEX</strong> | The standard format for web colors.
                  Uses hexadecimal notation like #FF5733 to represent RGB values.
                </p>
                <p>
                  <strong className="text-ink">RGB</strong> | Red, Green, Blue values from 0-255.
                  Perfect for CSS and programmatic color manipulation.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">Advanced color models</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">HSL</strong> | Hue, Saturation, Lightness model.
                  More intuitive for creating color variations and palettes.
                </p>
                <p>
                  <strong className="text-ink">Instant copy</strong> | Click to copy any format.
                  All conversions happen in real-time as you adjust colors.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
