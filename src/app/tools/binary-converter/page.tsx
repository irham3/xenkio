import { Metadata } from 'next';
import BinaryConverterClient from './client';

export const metadata: Metadata = {
  title: 'Binary Converter | Text to Binary & Binary to Text',
  description:
    'Convert text to binary code or decode binary strings back to readable text instantly. Supports UTF-8 text, emoji, and space, dash, or continuous binary formats.',
  keywords: [
    'binary converter',
    'text to binary',
    'binary to text',
    'binary decoder',
    'binary encoder',
    'ascii to binary',
    'binary code translator',
    'utf-8 binary converter',
  ],
  openGraph: {
    title: 'Binary Converter | Text to Binary & Binary to Text',
    description:
      'Convert text to binary and decode binary strings back to text in your browser.',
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

export default function BinaryConverterPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Binary Converter',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Convert text to binary code or decode binary strings back to readable UTF-8 text.',
    featureList: [
      'Text to binary conversion',
      'Binary to text decoding',
      'UTF-8 and emoji support',
      'Space, dash, and continuous binary formats',
      'Client-side conversion',
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <BinaryConverterClient />
      </section>

      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">How conversion works</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>Each UTF-8 byte becomes an 8-bit group, such as <code className="rounded bg-gray-100 px-1 font-mono text-xs">01000001</code> for A.</li>
                <li>Accented characters and emoji take more than one byte.</li>
                <li>Decoding accepts groups split by spaces, dashes or new lines, or one continuous string.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
