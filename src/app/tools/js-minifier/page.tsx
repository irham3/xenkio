import { Metadata } from 'next';
import JsMinifierClient from './client';

export const metadata: Metadata = {
  title: 'JavaScript Minifier & Beautifier',
  description: 'Minify and beautify JavaScript code instantly. Free online tool that removes comments and whitespace without renaming your variables. No signup required.',
  keywords: ['javascript minifier', 'js compressor', 'minify javascript online', 'js beautifier', 'js formatter', 'compress javascript', 'optimize javascript', 'reduce js file size'],
  openGraph: {
    title: 'JavaScript Minifier & Beautifier | Free Online Tool',
    description: 'Minify and beautify JavaScript code instantly. Remove comments and whitespace to optimize scripts. 100% client-side processing.',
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
    title: 'JavaScript Minifier & Beautifier',
    description: 'Minify and beautify JavaScript code instantly. Optimize your scripts for production.',
    images: ['/og-image.jpg'],
  },
};

export default function JsMinifierPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "JavaScript Minifier",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Minify and beautify JavaScript code instantly. Free online tool that removes comments and whitespace.",
    "featureList": [
      "Minify JavaScript",
      "Beautify JavaScript",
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
        <JsMinifierClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
          <div className="space-y-4 border-t border-gray-200 pt-12">
            <h2 className="text-xl font-semibold tracking-tight text-ink">What minifying changes</h2>
            <ul className="max-w-2xl list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
              <li>Comments are removed, except license comments (/*!, @license, @preserve).</li>
              <li>Variable names are not changed.</li>
              <li>Strings, template literals and regular expressions are left untouched.</li>
              <li>Line breaks that automatic semicolon insertion depends on are kept.</li>
              <li>Only plain JavaScript is supported, not JSX or TypeScript.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
