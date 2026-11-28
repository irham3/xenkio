import { Metadata } from 'next';
import LineNumbererClient from './client';

export const metadata: Metadata = {
  title: 'Line Numberer | Add or Remove Line Numbers',
  description:
    'Add decimal, padded, alphabetic, roman, and bracketed prefixes to every line or remove copied line numbers from text and code snippets.',
  keywords: [
    'line numberer',
    'add line numbers',
    'remove line numbers',
    'strip line numbers',
    'number lines online',
    'code snippet cleaner',
    'text line numbering',
  ],
  openGraph: {
    title: 'Line Numberer | Add or Remove Line Numbers',
    description:
      'Prefix each line with formats like 1., 1), [1], A., I., or i. and strip copied line numbers from code snippets and text.',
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

export default function LineNumbererPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Line Numberer',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Add decimal, padded, alphabetic, roman, and bracketed prefixes to every line or remove copied line numbers from text and code snippets.',
    featureList: [
      'Add decimal, padded, alphabetic, roman, and bracketed prefixes to every line',
      'Remove common line number prefixes',
      'Clean code snippets copied from blogs',
      'Client-side text processing',
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <LineNumbererClient />
      </section>

      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Add Line Numbers</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Quick Numbered Lists</strong> | Prefix each line with sequential
                  formats such as <code>1.</code>, <code>1)</code>, <code>[1]</code>, <code>A.</code>, <code>I.</code>, and <code>i.</code> for drafts, instructions, or
                  checklist-style text.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Code and Notes</strong> | Add visible line references before sharing
                  snippets, logs, or meeting notes with teammates.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Remove Copied Prefixes</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Clean Blog Snippets</strong> | Strip common prefixes like{' '}
                  <code>1.</code>, <code>1)</code>, <code>[1]</code>, <code>A.</code>, <code>I.</code>, and <code>i.</code> from copied
                  code without manually editing every line. Letters, Roman numerals and bare numbers are removed only
                  when they run in sequence, so ordinary words and values stay put.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Private by Default</strong> | All processing happens locally in your
                  browser, so pasted text never needs to leave your device.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
