import { Metadata } from 'next';
import DuplicateRemoverClient from './client';

export const metadata: Metadata = {
  title: 'Duplicate Line Remover',
  description: 'Remove duplicate lines from text instantly. Options for case sensitivity, trimming, empty line removal, and sorting. Free online duplicate line remover.',
  keywords: ['duplicate line remover', 'remove duplicates', 'unique lines', 'text cleaner', 'deduplicate text'],
  openGraph: {
    title: 'Duplicate Line Remover | Free Online Text Deduplication Tool',
    description: 'Remove duplicate lines from text with customizable options. Instant results.',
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

export default function DuplicateRemoverPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Duplicate Line Remover",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Remove duplicate lines from text instantly with customizable options.",
    "featureList": [
      "Remove duplicate lines",
      "Case sensitive matching",
      "Trim whitespace",
      "Remove empty lines",
      "Sort output"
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
        <DuplicateRemoverClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Text Deduplication</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Case Sensitive</strong> | Control whether uppercase
                  and lowercase variations are treated as duplicates or unique lines.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Trim Whitespace</strong> | Strip leading and trailing spaces from every line, so
                  lines that differ only in spacing count as duplicates. The first occurrence keeps its place.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Advanced Options</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Empty Line Removal</strong> | Strip out blank lines
                  from your output for cleaner, more compact results.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Sort Output</strong> | Alphabetically sort the
                  unique lines for easy scanning and organized output.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
