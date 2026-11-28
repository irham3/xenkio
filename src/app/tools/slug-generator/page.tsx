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
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">What is a URL Slug?</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  A <strong className="font-semibold text-ink">URL slug</strong> is the part of a web address that identifies a page in a readable format.
                  It&apos;s typically derived from a page title and made URL-friendly by removing special characters.
                </p>
                <p>
                  Latin accents and letters such as ß, ø and ł are converted to ASCII. Letters from other
                  scripts, such as Cyrillic, Arabic or Chinese, are kept as they are.
                </p>
                <p>
                  Good slugs are <strong className="font-semibold text-ink">short, descriptive, and lowercase</strong>.
                  They improve SEO and make links easier to read and share.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Separator Formats</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Hyphens (-)</strong> | The most common and SEO-recommended separator.
                  Used by most CMS platforms and blogs.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Underscores (_)</strong> | Common in file naming and some APIs.
                  Not recommended for SEO as Google treats them differently.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
