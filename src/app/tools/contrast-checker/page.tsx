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

      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">WCAG 2.1 levels</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>
                  <strong className="font-semibold text-ink">AA</strong> requires 4.5:1 for normal text and 3:1 for large text (18pt, or 14pt bold).
                </li>
                <li>
                  <strong className="font-semibold text-ink">AAA</strong> requires 7:1 for normal text and 4.5:1 for large text.
                </li>
                <li>
                  <strong className="font-semibold text-ink">Contrast ratio</strong> comes from the relative luminance of both colors and runs from 1:1 to 21:1.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
