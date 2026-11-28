import { Metadata } from 'next';
import TextReverserClient from './client';

export const metadata: Metadata = {
  title: 'Text Reverser | Reverse Text, Words & Lines Online',
  description: 'Reverse text characters, words, or lines instantly. Multiple reversal modes for creating mirror text and flipped content. Free online text reverser.',
  keywords: ['text reverser', 'reverse text', 'mirror text', 'flip text', 'reverse words', 'backward text'],
  openGraph: {
    title: 'Text Reverser | Free Online Text Reversal Tool',
    description: 'Reverse text characters, words, or lines with multiple modes. Instant results.',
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

export default function TextReverserPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Text Reverser",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Reverse text characters, words, or lines instantly with multiple reversal modes.",
    "featureList": [
      "Reverse characters",
      "Reverse each word",
      "Reverse word order",
      "Reverse each line",
      "Reverse line order"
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
        <TextReverserClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">What stays intact</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>Characters are reversed as whole symbols, so emoji, flags and combined accents do not break apart.</li>
                <li><strong className="font-semibold text-ink">Each word</strong> reverses the letters inside every word and leaves spacing and word order alone.</li>
                <li><strong className="font-semibold text-ink">Word order</strong> works line by line, so words never move to another line.</li>
                <li><strong className="font-semibold text-ink">Each line</strong> reverses the characters within a line, while <strong className="font-semibold text-ink">Line order</strong> moves whole lines and keeps a final newline at the end.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
