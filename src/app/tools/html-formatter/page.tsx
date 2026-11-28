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
          <div className="space-y-3 border-t border-gray-200 pt-12 [&>*]:max-w-2xl">
            <h2 className="text-xl font-semibold tracking-tight text-ink">What stays unchanged</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
              <li>Minify removes comments and collapses whitespace.</li>
              <li>It leaves the contents of pre, code, textarea, script and style elements as written.</li>
              <li>The tag warning only finds unclosed or unmatched tags; it is not a full validator.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
