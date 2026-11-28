import { Metadata } from 'next';
import HtmlFormatterClient from './client';



export const metadata: Metadata = {
  title: 'HTML Formatter & Beautifier',
  description: 'Format, beautify, and minify HTML code instantly. Free online tool with customizable indentation and attribute wrapping. No signup required.',
  keywords: ['html formatter', 'html beautifier', 'html prettifier', 'format html online', 'beautify html', 'html minifier', 'html code formatter', 'pretty print html', 'html indentation'],
  openGraph: {
    title: 'HTML Formatter & Beautifier | Free Online Tool',
    description: 'Format, beautify, and minify HTML code instantly with customizable options. 100% client-side processing.',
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
    title: 'HTML Formatter & Beautifier',
    description: 'Format and beautify HTML code instantly with customizable indentation options.',
    images: ['/og-image.jpg'],

  },
};

export default function HtmlFormatterPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "HTML Formatter",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Format, beautify, and minify HTML code instantly. Free online tool with customizable indentation.",
    "featureList": [
      "Beautify HTML",
      "Minify HTML",
      "Custom indentation",
      "Attribute wrapping"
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
        <HtmlFormatterClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
          <div className="grid gap-10 border-t border-gray-200 pt-12 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Why Format HTML?</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Readability</strong> | Properly formatted HTML with consistent
                  indentation makes code easier to read, understand, and maintain. Essential for team collaboration.
                </p>
                <p>
                  <strong className="text-ink">Debugging</strong> | When HTML is well-structured with clear
                  hierarchy, finding and fixing issues becomes significantly faster.
                </p>
                <p>
                  <strong className="text-ink">Code Review</strong> | Clean, formatted code is easier to
                  review and reduces the chance of bugs slipping through.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Features</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Customizable Indentation</strong> | Choose between spaces
                  or tabs, and set your preferred indent size (2, 4, or 8 characters).
                </p>
                <p>
                  <strong className="text-ink">Attribute Wrapping</strong> | Control how HTML attributes
                  are formatted with multiple wrapping options for long attribute lists.
                </p>
                <p>
                  <strong className="text-ink">Minification</strong> | Compress HTML by removing
                  comments and collapsing whitespace. The contents of pre, code, textarea, script and style elements
                  are left unchanged.
                </p>
              </div>
            </div>
          </div>

          {/* Additional SEO Content */}
          <div className="mt-12 pt-12 border-t border-gray-100">
            <h2 className="text-xl font-semibold tracking-tight text-ink mb-6">How to Use the HTML Formatter</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  1
                </div>
                <h3 className="font-semibold text-ink mb-2">Paste Your HTML</h3>
                <p className="text-sm text-gray-600">
                  Paste your unformatted HTML code into the input field or load a sample to see how it works.
                </p>
              </div>
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  2
                </div>
                <h3 className="font-semibold text-ink mb-2">Customize Options</h3>
                <p className="text-sm text-gray-600">
                  Adjust indentation style, size, and advanced options like attribute wrapping to match your preferences.
                </p>
              </div>
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  3
                </div>
                <h3 className="font-semibold text-ink mb-2">Copy or Download</h3>
                <p className="text-sm text-gray-600">
                  Click Format or Minify, then copy the result to your clipboard or download it as a file.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
