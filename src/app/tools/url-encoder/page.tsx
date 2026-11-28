import { Metadata } from 'next';
import UrlEncoder from './client';

export const metadata: Metadata = {
    title: 'URL Encoder / Decoder | Free Online Tool',
    description: 'Easily encode or decode URLs. Convert text to URL-safe format or decode encoded strings securely in your browser.',
    keywords: ['url encoder', 'url decoder', 'percent encoding', 'url escape', 'decode uri', 'web tools'],
    openGraph: {
        title: 'URL Encoder / Decoder | Free Online Tool',
        description: 'Secure, instant URL encoding and decoding directly in your browser.',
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

    }
};

export default function UrlEncoderPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "URL Encoder / Decoder",
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Free online tool to encode and decode URLs (Percent-encoding). Converts special characters to URL-safe strings.",
        "featureList": [
            "URL Encoding (Percent-encoding)",
            "URL Decoding",
            "Secure client-side processing",
            "One-click conversion"
        ]
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <UrlEncoder />
            </section>

            {/* SEO Content */}
            <section>
              <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                <div className="grid gap-10 lg:grid-cols-2">
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">How percent-encoding works</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>Reserved and non-ASCII characters become % followed by two hex digits per UTF-8 byte (RFC 3986).</li>
                      <li>A space becomes %20, while HTML form data writes it as +.</li>
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">What stays unencoded</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>Letters, digits and <code>- _ . ! ~ * &apos; ( )</code> are left as they are.</li>
                      <li>To keep <code>&amp;</code> or <code>=</code> inside one parameter value from breaking a query string, encode that value with full URL mode off.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>
        </div>
    );
}
