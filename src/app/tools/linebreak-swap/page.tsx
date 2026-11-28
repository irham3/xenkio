import { Metadata } from 'next';
import LinebreakSwapClient from './client';

export const metadata: Metadata = {
  title: 'Linebreak Swap: Spaces to Newlines and Back',
  description: 'Convert whitespace to line breaks or join lines into a single line. Swap spaces and tabs with newlines instantly. Free online text converter.',
  keywords: ['space to newline', 'newline to space', 'line break converter', 'whitespace to newline', 'join lines', 'split lines', 'text converter'],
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
