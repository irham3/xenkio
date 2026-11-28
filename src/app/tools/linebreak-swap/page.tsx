import { Metadata } from 'next';
import LinebreakSwapClient from './client';

export const metadata: Metadata = {
  title: 'Linebreak Swap | Convert Spaces to Newlines & Vice Versa',
  description: 'Convert whitespace to line breaks or join lines into a single line. Swap spaces and tabs with newlines instantly. Free online text converter.',
  keywords: ['space to newline', 'newline to space', 'line break converter', 'whitespace to newline', 'join lines', 'split lines', 'text converter'],
  openGraph: {
    title: 'Linebreak Swap | Free Online Space ↔ Newline Converter',
    description: 'Convert whitespace to line breaks or join lines into one. Instant, private, browser-based.',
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

export default function LinebreakSwapPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Linebreak Swap",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Convert whitespace to line breaks or join lines into a single line instantly.",
    "featureList": [
      "Replace spaces and tabs with newlines",
      "Replace newlines with spaces",
      "Split inline text into separate lines",
      "Join multiple lines into one line"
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
        <LinebreakSwapClient />
      </section>
    </div>
  );
}
