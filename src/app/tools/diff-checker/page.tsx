import { Metadata } from 'next';
import DiffCheckerClient from './client';

export const metadata: Metadata = {
  title: 'Diff Checker | Online Text Comparison Tool',
  description: 'Compare two texts and highlight differences instantly. Supports character, word, and line-by-line comparison with split and unified views.',
  keywords: ['diff checker', 'text comparison', 'compare text', 'diff tool', 'text diff', 'online diff', 'compare files', 'difference checker'],
  openGraph: {
    title: 'Diff Checker | Compare Text Online',
    description: 'Compare two texts and highlight differences. Supports multiple comparison modes and view options.',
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

export default function DiffCheckerPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Diff Checker",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Compare two texts and highlight differences instantly. Supports character, word, and line-by-line comparison.",
    "featureList": [
      "Compare text/code",
      "Split/Unified view",
      "Ignore case/whitespace",
      "Highlight differences"
    ]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />


      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-8">
        <DiffCheckerClient />
      </section>

      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Comparison limits</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>Large, very different texts stop after 5 seconds, so compare them by lines.</li>
                <li>Ignoring case or whitespace changes only the matching, not the text shown.</li>
                <li>
                  <strong className="font-semibold text-ink">Copied diffs</strong> mark changed lines with + and -, and inline edits as <code className="rounded bg-gray-100 px-1 font-mono text-xs">[-old-]{'{+new+}'}</code>.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
