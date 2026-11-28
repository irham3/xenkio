import { Metadata } from 'next';
import CssTriangleClient from './client';

export const metadata: Metadata = {
  title: 'CSS Triangle Generator',
  description: 'Create CSS triangles and arrows without images. Choose direction, size, and color with live preview and instant CSS code export.',
  keywords: ['css triangle', 'css triangle generator', 'css arrow', 'border triangle', 'css shapes', 'triangle maker', 'css border trick'],
  openGraph: {
    title: 'CSS Triangle Generator | Free Online Triangle Maker',
    description: 'Create CSS triangles and arrows without images. Copy CSS code instantly.',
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

export default function CssTrianglePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "CSS Triangle Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Create CSS triangles and arrows without images. Choose direction, size, and color with live preview.",
    "featureList": [
      "8 triangle directions",
      "Custom width and height",
      "Color picker with presets",
      "Live preview",
      "CSS code export"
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
        <CssTriangleClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">CSS triangle directions</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Cardinal directions</strong> | Create triangles
                  pointing up, down, left, or right. Perfect for tooltips, dropdowns, and navigation
                  arrows.
                </p>
                <p>
                  <strong className="text-ink">Diagonal directions</strong> | Generate corner
                  triangles pointing top-left, top-right, bottom-left, or bottom-right. Ideal for
                  decorative corners and ribbon effects.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">How it works</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">The border trick</strong> | CSS triangles use an
                  element with zero width and height. The visible triangle is formed by a colored
                  border, while adjacent transparent borders create the shape.
                </p>
                <p>
                  <strong className="text-ink">Instant export</strong> | Copy the generated CSS
                  code with one click. The live preview updates in real-time as you adjust the
                  triangle parameters.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
