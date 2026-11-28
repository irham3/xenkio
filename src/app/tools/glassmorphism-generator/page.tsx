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
          <div className="max-w-2xl space-y-3">
            <h2 className="text-xl font-semibold text-ink">Using the CSS</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
              <li>The effect only shows when something sits behind the element, such as an image or gradient.</li>
              <li>Check text contrast over the busiest part of the background and raise opacity if needed.</li>
              <li>The output includes -webkit-backdrop-filter for Safari versions that need the prefix.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
