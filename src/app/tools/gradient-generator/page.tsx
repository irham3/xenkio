import { Metadata } from 'next';
import GradientGeneratorClient from './client';

export const metadata: Metadata = {
  title: 'CSS Gradient Generator',
  description: 'Create beautiful CSS gradients with a visual editor. Linear, radial, and conic gradients with color stops, presets, and instant CSS code export.',
  keywords: ['gradient generator', 'css gradient', 'linear gradient', 'radial gradient', 'conic gradient', 'gradient maker', 'css background'],
  openGraph: {
    title: 'CSS Gradient Generator | Free Online Gradient Maker',
    description: 'Create beautiful CSS gradients with visual editor. Copy CSS code instantly.',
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

export default function GradientGeneratorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "CSS Gradient Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Create beautiful CSS gradients with a visual editor. Linear, radial, and conic gradients with color stops and presets.",
    "featureList": [
      "Linear gradients",
      "Radial gradients",
      "Conic gradients",
      "Draggable color stops editor",
      "Preset gradients",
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
        <GradientGeneratorClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-xl font-semibold text-ink">CSS gradient types</h2>
            <dl className="space-y-2 text-sm leading-relaxed text-gray-600">
              {[
                ['Linear', 'changes color along a straight line at the chosen angle.'],
                ['Radial', 'spreads color outward from a center point as a circle or ellipse.'],
                ['Conic', 'sweeps color around a center point, which suits color wheels and pie shapes.'],
              ].map(([term, desc]) => (
                <div key={term}>
                  <dt className="inline font-semibold text-ink">{term}</dt> <dd className="inline">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
