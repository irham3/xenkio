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
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Text Reversal Modes</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Reverse Characters</strong> | Flip every character in your
                  text to create mirror text. Great for fun messages and encoding.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Reverse Each Word</strong> | Reverse the letters within
                  each word while keeping the word order intact.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Reverse Word Order</strong> | Rearrange words in reverse
                  order while keeping each word&apos;s characters unchanged.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Line Reversal Options</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Reverse Each Line</strong> | Reverse the characters in
                  each line independently while keeping the line order.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Reverse Line Order</strong> | Flip the order of lines
                  so the last line appears first and vice versa.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
