import { Metadata } from 'next';
import WordCounterClient from './client';

export const metadata: Metadata = {
  title: 'Word Counter: Words and Characters',
  description: 'Count words, characters, sentences, and paragraphs instantly. Get reading time estimates and keyword density analysis. Free online word counter tool.',
  keywords: ['word counter', 'character counter', 'sentence counter', 'reading time', 'keyword density', 'text analysis'],
  openGraph: {
    title: 'Word Counter | Free Online Word & Character Counter',
    description: 'Count words, characters, sentences, and paragraphs. Get reading time and keyword density.',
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

export default function WordCounterPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Word Counter",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Count words, characters, sentences, and paragraphs instantly. Get reading time estimates and keyword density analysis.",
    "featureList": [
      "Word counting",
      "Character counting",
      "Sentence counting",
      "Reading time estimation",
      "Keyword density analysis"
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
        <WordCounterClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">How text is counted</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li><strong className="font-semibold text-ink">Characters</strong> are counted as you see them, so an emoji or accented letter counts once.</li>
                <li>Chinese, Japanese and Thai text is split into words with dictionary segmentation.</li>
                <li>Punctuation standing alone is not counted as a word.</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Keyword density</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>The list shows the ten most frequent words.</li>
                <li>Letter case is ignored and tokens made only of numbers are left out.</li>
                <li>Common words such as “the” are included.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
