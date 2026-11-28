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
          <div className="grid gap-10 border-t border-gray-200 pt-12 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Why Minify JavaScript?</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Performance</strong> | Minified JavaScript reduces file size by removing
                  unnecessary characters, leading to faster page load times and better user experience.
                </p>
                <p>
                  <strong className="text-ink">Bandwidth</strong> | Smaller JavaScript files consume less bandwidth,
                  which is especially important for mobile users and sites with high traffic.
                </p>
                <p>
                  <strong className="text-ink">Production Ready</strong> | Minification is a standard step in
                  preparing scripts for production deployment, ensuring optimal delivery.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Features</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Comment Removal</strong> | Strips single-line and multi-line comments to reduce file size.
                  License comments (/*!, @license, @preserve) are kept.
                </p>
                <p>
                  <strong className="text-ink">Whitespace Optimization</strong> | Removes unnecessary spaces, newlines, and tabs while leaving
                  strings, template literals and regular expressions untouched. Variable names are not changed, and
                  line breaks that automatic semicolon insertion depends on are kept. Plain JavaScript only: JSX and
                  TypeScript are not supported.
                </p>
                <p>
                  <strong className="text-ink">Beautification</strong> | Format minified JavaScript back into readable
                  code with proper indentation and structure for development.
                </p>
              </div>
            </div>
          </div>

          {/* Additional SEO Content */}
          <div className="mt-12 pt-12 border-t border-gray-100">
            <h2 className="text-xl font-semibold tracking-tight text-ink mb-6">How to Use the JavaScript Minifier</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  1
                </div>
                <h3 className="font-semibold text-ink mb-2">Paste Your JavaScript</h3>
                <p className="text-sm text-gray-600">
                  Paste your JavaScript code into the input field or load a sample to see how the minifier works.
                </p>
              </div>
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  2
                </div>
                <h3 className="font-semibold text-ink mb-2">Choose Action</h3>
                <p className="text-sm text-gray-600">
                  Select Minify to compress your JavaScript or Beautify to format it with proper indentation, then click the action button.
                </p>
              </div>
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  3
                </div>
                <h3 className="font-semibold text-ink mb-2">Copy or Download</h3>
                <p className="text-sm text-gray-600">
                  Copy the result to your clipboard or download it as a JavaScript file ready for use in your project.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
