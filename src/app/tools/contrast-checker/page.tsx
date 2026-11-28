import { Metadata } from 'next';
import ContrastCheckerClient from './client';

export const metadata: Metadata = {
  title: 'Color Contrast Checker',
  description: 'Check color contrast ratio for WCAG 2.1 AA and AAA compliance. Ensure your text is readable and accessible for all users.',
  keywords: ['contrast checker', 'wcag', 'color contrast', 'accessibility', 'a11y', 'contrast ratio', 'web accessibility'],
  openGraph: {
    title: 'Contrast Checker | WCAG Color Contrast Tool',
    description: 'Check color contrast ratios for WCAG 2.1 compliance. Ensure accessible color combinations.',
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

export default function ContrastCheckerPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Color Contrast Checker",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Check color contrast ratios for WCAG 2.1 AA and AAA compliance. Ensure accessible color combinations for all users.",
    "featureList": [
      "WCAG 2.1 contrast ratio calculation",
      "AA and AAA compliance checking",
      "Live text preview",
      "Color suggestions for passing contrast"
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
        <ContrastCheckerClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">Understanding color contrast</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">WCAG 2.1 guidelines</strong> | The Web Content Accessibility
                  Guidelines define minimum contrast ratios to ensure text is readable for users with low vision
                  or color deficiencies.
                </p>
                <p>
                  <strong className="text-ink">Contrast ratio</strong> | Calculated using relative luminance
                  of foreground and background colors. Ranges from 1:1 (no contrast) to 21:1 (maximum contrast).
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">Compliance levels</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">AA level</strong> | Requires 4.5:1 for normal text and 3:1
                  for large text (18pt+ or 14pt bold). This is the minimum recommended standard.
                </p>
                <p>
                  <strong className="text-ink">AAA level</strong> | Requires 7:1 for normal text and 4.5:1
                  for large text. This is the enhanced standard for optimal accessibility.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
