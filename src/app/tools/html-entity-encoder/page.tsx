import { Metadata } from 'next';
import HtmlEntityEncoderClient from './client';

export const metadata: Metadata = {
  title: 'HTML Entity Encoder & Decoder | Free Online Tool',
  description: 'Encode and decode HTML entities instantly. Convert special characters to HTML entities and back. Free online tool with no signup required.',
  keywords: ['html entity encoder', 'html entity decoder', 'encode html', 'decode html entities', 'html special characters', 'html entities converter', 'html escape tool'],
  openGraph: {
    title: 'HTML Entity Encoder & Decoder | Free Online Tool',
    description: 'Encode and decode HTML entities instantly. Convert special characters to HTML entities and back. 100% client-side processing.',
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
    title: 'HTML Entity Encoder & Decoder',
    description: 'Encode and decode HTML entities instantly. Convert special characters to safe HTML entities.',
    images: ['/og-image.jpg'],
  },
};

export default function HtmlEntityEncoderPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "HTML Entity Encoder",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Encode and decode HTML entities instantly. Free online tool that converts special characters to HTML entities.",
    "featureList": [
      "Encode HTML entities",
      "Decode HTML entities",
      "Handle named entities",
      "Handle numeric entities"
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
        <HtmlEntityEncoderClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
          <div className="grid gap-10 border-t border-gray-200 pt-12 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Why Encode HTML Entities?</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Security</strong> | Encoding HTML entities prevents cross-site
                  scripting (XSS) attacks by ensuring special characters are rendered as text, not executed as code.
                </p>
                <p>
                  <strong className="text-ink">Correctness</strong> | Characters like &lt;, &gt;, and &amp; have
                  special meaning in HTML. Encoding them ensures your content displays exactly as intended.
                </p>
                <p>
                  <strong className="text-ink">Compatibility</strong> | HTML entities ensure that special and
                  non-ASCII characters render consistently across all browsers and platforms.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Features</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Full Encoding</strong> | Encodes all HTML special characters
                  including &lt;, &gt;, &amp;, quotes, and non-ASCII characters to their entity equivalents.
                </p>
                <p>
                  <strong className="text-ink">Smart Decoding</strong> | Decodes named entities (&amp;amp;,
                  &amp;lt;), decimal entities (&amp;#123;), and hexadecimal entities (&amp;#x7B;).
                </p>
                <p>
                  <strong className="text-ink">Instant Stats</strong> | See the number of entities
                  processed, character counts, and size differences at a glance.
                </p>
              </div>
            </div>
          </div>

          {/* Additional SEO Content */}
          <div className="mt-12 pt-12 border-t border-gray-100">
            <h2 className="text-xl font-semibold tracking-tight text-ink mb-6">How to Use the HTML Entity Encoder</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  1
                </div>
                <h3 className="font-semibold text-ink mb-2">Paste Your HTML</h3>
                <p className="text-sm text-gray-600">
                  Paste your HTML code or encoded entities into the input field, or load a sample to get started.
                </p>
              </div>
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  2
                </div>
                <h3 className="font-semibold text-ink mb-2">Choose Action</h3>
                <p className="text-sm text-gray-600">
                  Select Encode to convert special characters to entities, or Decode to convert entities back, then click the action button.
                </p>
              </div>
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  3
                </div>
                <h3 className="font-semibold text-ink mb-2">Copy or Download</h3>
                <p className="text-sm text-gray-600">
                  Copy the result to your clipboard or download it as an HTML file ready for use in your project.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
