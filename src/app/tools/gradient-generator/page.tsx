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
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">CSS gradient types</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Linear gradient</strong> | Creates a smooth
                  transition between colors along a straight line. Control the direction with angle
                  presets or a custom degree value.
                </p>
                <p>
                  <strong className="text-ink">Radial gradient</strong> | Colors radiate
                  outward from a center point. Choose between circle and ellipse shapes with
                  adjustable position.
                </p>
                <p>
                  <strong className="text-ink">Conic gradient</strong> | Colors transition
                  around a center point, creating pie-chart-like effects. Great for color wheels and
                  decorative backgrounds.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">How to use</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Color stops</strong> | Add multiple color stops
                  to create complex gradients. Drag a handle on the stop bar or use the position
                  slider, and click the bar to add a stop.
                </p>
                <p>
                  <strong className="text-ink">Instant export</strong> | Copy the generated CSS
                  code with one click. The live preview updates in real-time as you adjust the
                  gradient parameters.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
