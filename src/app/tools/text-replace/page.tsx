import { Metadata } from 'next';
import TextReplaceClient from './client';

export const metadata: Metadata = {
  title: 'Text Replace | Find and Replace Text Online',
  description: 'Find and replace text instantly. Supports plain text and regex patterns, case-sensitive matching, and replace all. Free online text replace tool.',
  keywords: ['text replace', 'find and replace', 'text search replace', 'regex replace', 'string replace', 'bulk text replace'],
  openGraph: {
    title: 'Text Replace | Free Online Find and Replace Tool',
    description: 'Find and replace text instantly with plain text or regex. Case-sensitive matching and replace all support.',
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

export default function TextReplacePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Text Replace",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
    "description": "Find and replace text with plain text or regex patterns. Supports case-sensitive matching and replace all.",
    "featureList": ["Find and Replace", "Regex Support", "Case Sensitive", "Replace All", "Capture Group References"]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <TextReplaceClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Text Replace Features</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Find &amp; Replace</strong> | Search for specific text and replace it with new content.
                  Works with any length of text.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Case Sensitive</strong> | Toggle case-sensitive matching to control whether uppercase and lowercase letters are treated differently.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Advanced Options</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Regex Support</strong> | Use JavaScript regular expressions with $1 capture groups. A pattern that runs longer than 5 seconds is stopped.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Replace All</strong> | Choose to replace all occurrences or just the first match found in your text.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
