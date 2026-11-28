import { Metadata } from 'next';
import BorderRadiusClient from './client';

export const metadata: Metadata = {
  title: 'CSS Border Radius Generator',
  description: 'Generate custom CSS border-radius values with a visual editor. Control individual corners, choose units, use presets, and copy CSS code instantly.',
  keywords: ['border radius generator', 'css border radius', 'rounded corners', 'border radius tool', 'css generator', 'border radius preview'],
  openGraph: {
    title: 'CSS Border Radius Generator | Free Online Tool',
    description: 'Generate custom CSS border-radius with visual editor. Copy CSS code instantly.',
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

export default function BorderRadiusPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "CSS Border Radius Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Generate custom CSS border-radius values with a visual editor. Control individual corners, use preset shapes, and copy CSS code instantly.",
    "featureList": [
      "Individual corner control",
      "Elliptical corners with separate horizontal and vertical radii",
      "Linked/unlinked mode",
      "Multiple unit support (px, %, rem, em)",
      "Preset shapes",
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
        <BorderRadiusClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">Understanding border radius</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Single value</strong> | Apply the same radius to
                  all four corners for uniform rounded corners. Link all corners together for quick
                  adjustments.
                </p>
                <p>
                  <strong className="text-ink">Individual corners</strong> | Control each corner
                  independently to create unique shapes like speech bubbles, tabs, tickets, and organic
                  blob shapes.
                </p>
                <p>
                  <strong className="text-ink">Elliptical corners</strong> | Give each corner a
                  separate horizontal and vertical radius. The output uses the slash syntax, for
                  example 30% 70% / 40% 60%.
                </p>
                <p>
                  <strong className="text-ink">Units</strong> | Choose between px for fixed
                  sizes, % for responsive shapes, or rem/em for scalable designs that adapt to font
                  size.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">How to use</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Preset shapes</strong> | Start with a preset
                  shape like Pill, Leaf, or Drop and fine-tune the values to match your design.
                </p>
                <p>
                  <strong className="text-ink">Instant export</strong> | Copy the generated CSS
                  code with one click. The live preview updates in real-time as you adjust the
                  border-radius parameters.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
