import { Metadata } from 'next';
import CssMinifierClient from './client';

export const metadata: Metadata = {
  title: 'CSS Minifier & Beautifier',
  description: 'Minify and beautify CSS code instantly. Free online tool that removes comments, whitespace, and optimizes your stylesheets for production. No signup required.',
  keywords: ['css minifier', 'css compressor', 'minify css online', 'css beautifier', 'css formatter', 'compress css', 'optimize css', 'reduce css file size'],
  openGraph: {
    title: 'CSS Minifier & Beautifier | Free Online Tool',
    description: 'Minify and beautify CSS code instantly. Remove comments and whitespace to optimize stylesheets. 100% client-side processing.',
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
  twitter: {
    card: 'summary_large_image',
    title: 'CSS Minifier & Beautifier',
    description: 'Minify and beautify CSS code instantly. Optimize your stylesheets for production.',
    images: ['/og-image.jpg'],
  },
};

export default function CssMinifierPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "CSS Minifier",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Minify and beautify CSS code instantly. Free online tool that removes comments and whitespace.",
    "featureList": [
      "Minify CSS",
      "Beautify CSS",
      "Remove comments",
      "Compression statistics"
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
        <CssMinifierClient />
      </section>

      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">What minifying removes</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>
                  <strong className="font-semibold text-ink">Comments</strong> are stripped, except license comments that start with <code className="rounded bg-gray-100 px-1 font-mono text-xs">{'/*!'}</code>.
                </li>
                <li>
                  <strong className="font-semibold text-ink">Whitespace</strong> such as spaces, new lines and tabs is removed where CSS syntax does not need it.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
