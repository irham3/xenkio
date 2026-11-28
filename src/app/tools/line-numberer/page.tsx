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
    </div>
  );
}
