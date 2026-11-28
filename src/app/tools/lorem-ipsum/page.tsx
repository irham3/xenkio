import { Metadata } from 'next';
import LoremIpsumClient from './client';

export const metadata: Metadata = {
  title: 'Lorem Ipsum Generator',
  description: 'Generate lorem ipsum placeholder text in paragraphs, sentences, or words. Customize length and format for your design and development projects.',
  keywords: ['lorem ipsum generator', 'placeholder text', 'dummy text', 'lorem ipsum', 'filler text', 'text generator'],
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
    </div>
  );
}
