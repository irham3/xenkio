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
          <div className="space-y-3 border-t border-gray-200 pt-12 [&>*]:max-w-2xl">
            <h2 className="text-xl font-semibold tracking-tight text-ink">What encoding protects</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
              <li>Encoding &lt;, &gt;, &amp; and quotes stops text from being read as markup.</li>
              <li>It covers HTML text and quoted attribute values only.</li>
              <li>Text placed in scripts, styles or URLs needs different escaping to prevent XSS.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
