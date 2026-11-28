import { Metadata } from 'next';
import LoremIpsumClient from './client';

export const metadata: Metadata = {
  title: 'Lorem Ipsum Generator',
  description: 'Generate lorem ipsum placeholder text in paragraphs, sentences, or words. Customize length and format for your design and development projects.',
  keywords: ['lorem ipsum generator', 'placeholder text', 'dummy text', 'lorem ipsum', 'filler text', 'text generator'],
  openGraph: {
    title: 'Lorem Ipsum Generator | Free Placeholder Text Generator',
    description: 'Generate lorem ipsum placeholder text in paragraphs, sentences, or words. Free online tool for designers and developers.',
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

export default function LoremIpsumPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Lorem Ipsum Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
    "description": "Generate lorem ipsum placeholder text in paragraphs, sentences, or words.",
    "featureList": ["Paragraphs", "Sentences", "Words", "Custom Length", "Start with Lorem Ipsum", "Copy to Clipboard"]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <LoremIpsumClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">What is Lorem Ipsum?</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Lorem Ipsum</strong> is standard placeholder text used in the
                  printing and typesetting industry since the 1500s.
                </p>
                <p>
                  It helps designers and developers focus on layout and visual design without
                  being distracted by readable content.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Why Use Placeholder Text?</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Design Mockups</strong> | Fill layouts with realistic-looking
                  text to preview how final content will appear.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Development</strong> | Test text rendering, overflow handling,
                  and responsive layouts with varying text lengths.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
