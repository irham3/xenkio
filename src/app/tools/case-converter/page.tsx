import { Metadata } from 'next';
import CaseConverterClient from './client';

export const metadata: Metadata = {
  title: 'Case Converter | Transform Text to Any Case Online',
  description: 'Convert text between uppercase, lowercase, title case, camelCase, snake_case, kebab-case and more. Free online text case converter tool.',
  keywords: ['case converter', 'text converter', 'uppercase', 'lowercase', 'title case', 'camelCase', 'snake_case', 'kebab-case'],
  openGraph: {
    title: 'Case Converter | Free Online Text Case Converter',
    description: 'Convert text between uppercase, lowercase, title case, camelCase, snake_case, and more formats instantly.',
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

export default function CaseConverterPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Case Converter",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
    "description": "Convert text between uppercase, lowercase, title case, camelCase, and more.",
    "featureList": ["UPPERCASE", "lowercase", "Title Case", "camelCase", "snake_case", "kebab-case"]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <CaseConverterClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Text Case Formats</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Title Case</strong> | Capitalize the first letter of each word.
                  Ideal for headings and titles.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Sentence case</strong> | Capitalize the first letter of each sentence and lowercase the rest.
                  Standard for body text.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Developer Cases</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">camelCase</strong> | Common in JavaScript, Java.
                  Join words with first letter lowercase.
                </p>
                <p>
                  <strong className="font-semibold text-ink">snake_case</strong> | Common in Python, Ruby.
                  Words separated by underscores. Developer cases convert each line separately.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
