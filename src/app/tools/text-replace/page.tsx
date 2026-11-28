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
          <div className="grid gap-10">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Matching rules</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>Plain text mode inserts the replacement exactly as typed.</li>
                <li><strong className="font-semibold text-ink">Regex mode</strong> uses JavaScript regular expression syntax.</li>
                <li>Use <code>$1</code> or <code>$&amp;</code> in the replacement to reuse matched groups, and <code>\n</code> or <code>\t</code> for line breaks and tabs.</li>
                <li>In regex mode, <code>^</code> and <code>$</code> match at every line break.</li>
                <li>A pattern that runs longer than 5 seconds is stopped.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
