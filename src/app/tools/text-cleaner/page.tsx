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
          <div className="grid gap-10">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">What each option does</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li><strong className="font-semibold text-ink">Multiple spaces</strong> also collapses runs of non-breaking and ideographic spaces; tabs are handled separately.</li>
                <li><strong className="font-semibold text-ink">Blank lines</strong> includes lines that hold only whitespace.</li>
                <li><strong className="font-semibold text-ink">Duplicate lines</strong> removes only repeats that sit next to each other, not matches elsewhere in the text.</li>
                <li><strong className="font-semibold text-ink">Tabs to spaces</strong> replaces each tab with four spaces.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
