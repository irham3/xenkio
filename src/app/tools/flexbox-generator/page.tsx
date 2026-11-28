import { Metadata } from 'next';
import FlexboxGeneratorClient from './client';

export const metadata: Metadata = {
  title: 'CSS Flexbox Generator',
  description: 'Create CSS flexbox layouts visually with a live preview. Configure flex direction, wrapping, alignment, gap, and item properties. Copy CSS code instantly.',
  keywords: ['flexbox generator', 'css flexbox', 'flexbox layout', 'css layout tool', 'flexbox builder', 'css tool', 'flex container'],
  openGraph: {
    title: 'CSS Flexbox Generator | Free Online Flexbox Builder',
    description: 'Create CSS flexbox layouts visually with live preview. Copy CSS code instantly.',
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

export default function FlexboxGeneratorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "CSS Flexbox Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Create CSS flexbox layouts visually with a live preview editor. Configure container and item properties with instant CSS code export.",
    "featureList": [
      "Flex direction control",
      "Flex wrap options",
      "Justify content alignment",
      "Align items control",
      "Gap spacing",
      "Individual item properties",
      "Layout presets",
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
        <FlexboxGeneratorClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">CSS flexbox properties</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">flex-direction</strong> | Defines the main axis
                  direction. Use row for horizontal or column for vertical layouts. Reverse variants
                  flip the order of items.
                </p>
                <p>
                  <strong className="text-ink">justify-content</strong> | Aligns items along the
                  main axis. Options include start, end, center, space-between, space-around, and
                  space-evenly for distributing space.
                </p>
                <p>
                  <strong className="text-ink">align-items</strong> | Aligns items along the cross
                  axis. Stretch fills the container height, while center and baseline provide different
                  vertical alignment options.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">How to use</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Container controls</strong> | Adjust flex direction,
                  wrapping, alignment, and gap on the left panel. The live preview updates instantly as
                  you change settings.
                </p>
                <p>
                  <strong className="text-ink">Item properties</strong> | Click any item in the
                  preview to customize its individual flex-grow, flex-shrink, flex-basis, order, and
                  align-self properties.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
