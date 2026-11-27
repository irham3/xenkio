import { Metadata } from 'next';
import JsMinifierClient from './client';

export const metadata: Metadata = {
  title: 'JavaScript Minifier & Beautifier | Free Online JS Compressor',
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
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Hero Section */}
      <section className="bg-white">
        <div className="container mx-auto px-4 pt-16 pb-12 max-w-5xl">
          <div className="text-center space-y-4">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 tracking-tight">
              JavaScript Minifier
            </h1>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Minify and beautify your JavaScript code to optimize file size and improve readability
            </p>
          </div>
        </div>
      </section>

      {/* Tool Section */}
      <section className="container mx-auto px-4 max-w-5xl">
        <JsMinifierClient />
      </section>

      {/* SEO Content */}
      <section className="bg-white">
        <div className="container mx-auto px-4 py-16 max-w-4xl">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-gray-900">Why Minify JavaScript?</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-gray-800">Performance</strong> | Minified JavaScript reduces file size by removing
                  unnecessary characters, leading to faster page load times and better user experience.
                </p>
                <p>
                  <strong className="text-gray-800">Bandwidth</strong> | Smaller JavaScript files consume less bandwidth,
                  which is especially important for mobile users and sites with high traffic.
                </p>
                <p>
                  <strong className="text-gray-800">Production Ready</strong> | Minification is a standard step in
                  preparing scripts for production deployment, ensuring optimal delivery.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-gray-900">Features</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-gray-800">Comment Removal</strong> | Strips single-line and multi-line comments to reduce file size.
                  License comments (/*!, @license, @preserve) are kept.
                </p>
                <p>
                  <strong className="text-gray-800">Whitespace Optimization</strong> | Removes unnecessary spaces, newlines, and tabs while leaving
                  strings, template literals and regular expressions untouched. Variable names are not changed, and
                  line breaks that automatic semicolon insertion depends on are kept. Plain JavaScript only: JSX and
                  TypeScript are not supported.
                </p>
                <p>
                  <strong className="text-gray-800">Beautification</strong> | Format minified JavaScript back into readable
                  code with proper indentation and structure for development.
                </p>
              </div>
            </div>
          </div>

          {/* Additional SEO Content */}
          <div className="mt-12 pt-12 border-t border-gray-100">
            <h2 className="text-xl font-bold text-gray-900 mb-6">How to Use the JavaScript Minifier</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-4 bg-gray-50 rounded-xl">
                <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 font-bold text-sm mb-3">
                  1
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Paste Your JavaScript</h3>
                <p className="text-sm text-gray-600">
                  Paste your JavaScript code into the input field or load a sample to see how the minifier works.
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 font-bold text-sm mb-3">
                  2
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Choose Action</h3>
                <p className="text-sm text-gray-600">
                  Select Minify to compress your JavaScript or Beautify to format it with proper indentation, then click the action button.
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 font-bold text-sm mb-3">
                  3
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Copy or Download</h3>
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
