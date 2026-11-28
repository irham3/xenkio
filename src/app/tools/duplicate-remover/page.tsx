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
          <div className="max-w-2xl space-y-3 text-sm text-gray-600 leading-relaxed">
            <h2 className="text-xl font-semibold tracking-tight text-ink">How lines are matched</h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>The first occurrence keeps its place unless Sort output is on.</li>
              <li>Trim whitespace removes leading and trailing spaces, so lines differing only there match.</li>
              <li>With Case sensitive off, lines differing only in letter case match.</li>
              <li>Sort output orders numbers by value, so 2 comes before 10.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
