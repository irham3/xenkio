import { Metadata } from 'next';
import RegexTesterClient from './client';

export const metadata: Metadata = {
  title: 'Regex Tester and Debugger Online',
  description: 'Test and debug JavaScript regular expressions with live matching, match highlighting, capture groups and replacement preview.',
  keywords: ['regex tester', 'regular expression tester', 'regex debugger', 'regex validator', 'pattern matching', 'regex online', 'javascript regex'],
  openGraph: {
    title: 'Regex Tester | Online Regular Expression Tester',
    description: 'Test and debug regular expressions instantly with live matching and detailed results. Free online regex tester.',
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

export default function RegexTesterPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Regex Tester",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Test and debug regular expressions with live matching and detailed match information.",
    "featureList": [
      "Live regex matching",
      "Match highlighting",
      "JavaScript regex flags",
      "Capture groups and replacement preview"
    ]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />


      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-8">
        <RegexTesterClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
          <div className="grid gap-10 border-t border-gray-200 pt-12 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">JavaScript Regex Flags</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Global (g)</strong> | Find all matches in the string, not just the first one. Essential for replacing or counting all occurrences.
                </p>
                <p>
                  <strong className="text-ink">Case Insensitive (i)</strong> | Match regardless of letter case. Makes [a-z] also match uppercase letters.
                </p>
                <p>
                  <strong className="text-ink">Multiline (m)</strong> | Changes behavior of ^ and $ to match start/end of each line instead of the whole string.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Common Use Cases</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Input Validation</strong> | Validate email addresses, phone numbers, URLs, and other structured data formats.
                </p>
                <p>
                  <strong className="text-ink">Text Extraction</strong> | Extract specific patterns from text like dates, prices, or identifiers.
                </p>
                <p>
                  <strong className="text-ink">Search & Replace</strong> | Find and transform text patterns in documents or code.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
