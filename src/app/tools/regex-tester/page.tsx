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
          <div className="grid gap-10 border-t border-gray-200 pt-12 text-sm leading-relaxed text-gray-600 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">JavaScript regex flags</h2>
              <ul className="space-y-2">
                <li><strong className="font-semibold text-ink">g</strong> finds every match instead of the first one.</li>
                <li><strong className="font-semibold text-ink">i</strong> ignores letter case.</li>
                <li><strong className="font-semibold text-ink">m</strong> makes ^ and $ match at the start and end of each line.</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Limits</h2>
              <p>Patterns use JavaScript syntax, so other engines may behave differently.</p>
              <p>A run stops after 3 seconds, which usually points to catastrophic backtracking.</p>
              <p>Counting stops at 1,000 matches, and the list shows the first 50.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
