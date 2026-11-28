import { Metadata } from 'next';
import TextAffixerClient from './client';

export const metadata: Metadata = {
  title: 'Text Affixer | Add Prefixes & Suffixes Online',
  description:
    'Add prefixes and suffixes to each line or an entire text block instantly. Free online text affixer tool with client-side processing.',
  keywords: [
    'text affixer',
    'add prefix to text',
    'add suffix to text',
    'prefix suffix tool',
    'add text to each line',
    'line prefixer',
    'line suffixer',
  ],
  openGraph: {
    title: 'Text Affixer | Add Prefixes and Suffixes Online',
    description: 'Add text before or after each line, or wrap a full text block instantly.',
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

export default function TextAffixerPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Text Affixer',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description: 'Add prefixes and suffixes to each line or an entire text block instantly.',
    featureList: [
      'Add prefix to each line',
      'Add suffix to each line',
      'Wrap entire text blocks',
      'Skip empty lines',
      'Copy generated output',
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <TextAffixerClient />
      </section>

      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-gray-600">
            <h2 className="text-xl font-semibold tracking-tight text-ink">How lines are counted</h2>
            <p>With skip empty lines on, lines that hold only spaces stay unchanged.</p>
            <p>A line break at the very end of the input does not count as an extra line.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
