import { Metadata } from 'next';
import GlassmorphismGeneratorClient from './client';

export const metadata: Metadata = {
  title: 'Glassmorphism Generator',
  description: 'Create beautiful glassmorphism effects with live preview. Adjust blur, opacity, saturation, border, and export CSS code instantly.',
  keywords: ['glassmorphism generator', 'glass ui', 'css glassmorphism', 'frosted glass css', 'backdrop filter', 'glass effect generator', 'css tool'],
  openGraph: {
    title: 'Glassmorphism Generator | Free Online Glass UI Maker',
    description: 'Create beautiful glassmorphism effects with live preview and copy CSS code instantly.',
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

export default function GlassmorphismGeneratorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Glassmorphism Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Create beautiful glassmorphism effects with live preview. Adjust blur, opacity, saturation, and border radius with instant CSS code export.",
    "featureList": [
      "Adjustable blur and opacity",
      "Backdrop filter saturation control",
      "Border opacity and radius controls",
      "Multiple background presets",
      "Glass effect presets",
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
        <GlassmorphismGeneratorClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">Glassmorphism CSS properties</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Backdrop filter</strong> | The key property for
                  glassmorphism. Applies blur and saturation effects to the area behind the element,
                  creating the frosted glass look.
                </p>
                <p>
                  <strong className="text-ink">Background opacity</strong> | A semi-transparent
                  background color lets the blur effect show through while providing enough contrast
                  for content readability.
                </p>
                <p>
                  <strong className="text-ink">Border</strong> | A subtle semi-transparent border
                  enhances the glass edge effect and helps distinguish the element from the background.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">How to use</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Adjust controls</strong> | Use the sliders to fine-tune
                  the blur amount, background opacity, saturation, border opacity, and border radius
                  until you achieve the desired glass effect.
                </p>
                <p>
                  <strong className="text-ink">Copy &amp; use</strong> | Click the {'"'}Copy CSS{'"'}
                  button to copy the generated CSS code. Paste it into your stylesheet and apply the
                  class to any element for an instant glassmorphism effect.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
