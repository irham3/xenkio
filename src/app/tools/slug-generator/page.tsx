import { Metadata } from 'next';
import SlugGeneratorClient from './client';

export const metadata: Metadata = {
  title: 'Slug Generator | Create URL-Friendly Slugs Online',
  description: 'Generate clean, URL-friendly slugs from any text. Supports custom separators, max length, and multiple formats. Free online slug generator tool.',
  keywords: ['slug generator', 'url slug', 'url friendly', 'seo slug', 'permalink generator', 'slug converter', 'text to slug'],
  openGraph: {
    title: 'Slug Generator | Free Online URL Slug Generator',
    description: 'Generate clean, URL-friendly slugs from any text instantly. Supports hyphens, underscores, and dots.',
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

export default function SlugGeneratorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Slug Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
    "description": "Generate clean, URL-friendly slugs from any text.",
    "featureList": ["Hyphen separator", "Underscore separator", "Dot separator", "Lowercase conversion", "Max length control", "Accent removal"]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <SlugGeneratorClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 text-sm leading-relaxed text-gray-600 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Characters</h2>
              <p>Latin accents and letters such as ß, ø and ł are converted to ASCII.</p>
              <p>Letters from other scripts, such as Cyrillic, Arabic or Chinese, are kept as they are.</p>
            </div>
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Separators</h2>
              <ul className="space-y-2">
                <li><strong className="font-semibold text-ink">Hyphens (-)</strong> are the usual choice and the one recommended for SEO.</li>
                <li><strong className="font-semibold text-ink">Underscores (_)</strong> suit file names and some APIs, but Google treats them differently.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
