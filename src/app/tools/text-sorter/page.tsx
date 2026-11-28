import { Metadata } from 'next';
import TextSorterClient from './client';

export const metadata: Metadata = {
  title: 'Text Sorter: Sort Lines Online',
  description:
    'Sort any text or list with 10 modes: A→Z, Z→A, natural, numeric, length, reverse, and shuffle. Remove duplicates, trim, and choose custom separators. Free & private.',
  keywords: [
    'text sorter',
    'sort lines',
    'alphabetical sorter',
    'sort list online',
    'natural sort',
    'numeric sort',
    'sort by length',
    'reverse list',
    'shuffle list',
    'remove duplicates',
    'list sorter',
  ],
  openGraph: {
    title: 'Text Sorter | Free Online List & Line Sorter',
    description:
      'Sort lists alphabetically, numerically, naturally, by length, reverse, or shuffle. Deduplicate and trim in one click.',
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

export default function TextSorterPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Text Sorter',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Sort any text or list with multiple modes including alphabetical, natural, numeric, by length, reverse, and shuffle.',
    featureList: [
      'Alphabetical A → Z and Z → A sorting',
      'Natural order sorting (item2 before item10)',
      'Numeric ascending and descending',
      'Sort by line length',
      'Reverse current order',
      'Random shuffle (Fisher–Yates)',
      'Remove duplicates',
      'Trim and remove empty items',
      'Custom separators: newline, comma, semicolon, space, tab, pipe',
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <TextSorterClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Sorting rules</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li><strong className="font-semibold text-ink">Natural order</strong> compares embedded numbers by value, so item2 comes before item10.</li>
                <li><strong className="font-semibold text-ink">Numeric</strong> sorts by the first number in each entry, reading commas as thousands separators.</li>
                <li>Entries without a number go last in both directions.</li>
                <li><strong className="font-semibold text-ink">Length</strong> counts visible characters, so one emoji counts once, and ties are sorted alphabetically.</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Separators and cleanup</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>Output uses the separator you picked.</li>
                <li><strong className="font-semibold text-ink">Remove duplicates</strong> runs before sorting and ignores letter case unless Case sensitive is on.</li>
                <li>A single newline at the end of the input does not count as an extra entry.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
