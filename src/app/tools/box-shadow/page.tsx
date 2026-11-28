import { Metadata } from 'next';
import BoxShadowClient from './client';

export const metadata: Metadata = {
  title: 'Box Shadow Generator',
  description: 'Create beautiful CSS box shadows with a visual editor. Multiple layers, inset shadows, color and opacity controls, presets, and instant CSS code export.',
  keywords: ['box shadow generator', 'css box shadow', 'shadow generator', 'css shadow', 'box shadow maker', 'css tool', 'shadow editor'],
  openGraph: {
    title: 'Box Shadow Generator | Free Online CSS Shadow Maker',
    description: 'Create beautiful CSS box shadows with visual editor. Copy CSS code instantly.',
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

export default function BoxShadowPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Box Shadow Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Create beautiful CSS box shadows with a visual editor. Multiple layers, inset shadows, color and opacity controls, and presets.",
    "featureList": [
      "Multiple shadow layers",
      "Inset shadow support",
      "Color and opacity controls",
      "Shadow presets",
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
        <BoxShadowClient />
      </section>

      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Shadow values</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>
                  <strong className="font-semibold text-ink">Offsets</strong> move the shadow right and down when positive, left and up when negative.
                </li>
                <li>
                  <strong className="font-semibold text-ink">Spread</strong> grows the shadow when positive and shrinks it when negative.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
