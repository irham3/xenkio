import { Metadata } from 'next';
import TextCleanerClient from './client';

export const metadata: Metadata = {
  title: 'Text Cleaner: Remove Extra Spaces',
  description: 'Clean up messy text instantly. Remove extra spaces, duplicate lines, blank lines, and trailing whitespace. Free online text cleaner tool.',
  keywords: ['text cleaner', 'remove extra spaces', 'remove duplicate lines', 'remove blank lines', 'clean text', 'text formatter', 'whitespace remover'],
  openGraph: {
    title: 'Text Cleaner | Free Online Text Cleanup Tool',
    description: 'Remove extra spaces, duplicate lines, and clean up messy text instantly. No data sent to servers.',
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

export default function TextCleanerPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Text Cleaner",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
    "description": "Remove extra spaces, duplicate lines, and clean up messy text.",
    "featureList": ["Trim Lines", "Remove Multiple Spaces", "Remove Blank Lines", "Remove Consecutive Duplicate Lines", "Remove Trailing Newlines", "Tabs to Spaces"]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <TextCleanerClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Cleaning Options</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Trim Lines</strong> | Remove leading and trailing
                  whitespace from each line for consistent formatting.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Multiple Spaces</strong> | Collapse repeated spaces
                  into a single space for cleaner text.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Blank Lines</strong> | Remove empty lines to
                  reduce unnecessary vertical spacing.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Advanced Cleanup</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Duplicate Lines</strong> | Remove consecutive
                  duplicate lines to eliminate redundancy.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Tabs to Spaces</strong> | Convert tab characters
                  to spaces for consistent indentation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
