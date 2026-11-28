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

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">CSS box shadow properties</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Offset X &amp; Y</strong> | Control the horizontal
                  and vertical position of the shadow. Positive values move the shadow right and down,
                  while negative values move it left and up.
                </p>
                <p>
                  <strong className="text-ink">Blur radius</strong> | The larger the value, the
                  more blurred the shadow becomes. A value of zero creates a sharp shadow with no blur
                  effect.
                </p>
                <p>
                  <strong className="text-ink">Spread radius</strong> | Positive values expand the
                  shadow beyond the element size, while negative values shrink the shadow smaller than
                  the element.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">How to use</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Multiple layers</strong> | Add multiple shadow
                  layers to create complex, realistic shadow effects. Each layer has its own offset,
                  blur, spread, and color settings.
                </p>
                <p>
                  <strong className="text-ink">Instant export</strong> | Copy the generated CSS
                  code with one click. The live preview updates in real-time as you adjust the shadow
                  parameters.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
