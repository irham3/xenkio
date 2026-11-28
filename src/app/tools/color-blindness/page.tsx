import { Metadata } from 'next';
import ColorBlindnessClient from './client';

export const metadata: Metadata = {
  title: 'Color Blindness Simulator',
  description:
    'Simulate how your designs look to people with color blindness. Test for protanopia, deuteranopia, tritanopia and more. Free accessibility testing tool.',
  keywords: [
    'color blindness simulator',
    'color vision deficiency',
    'protanopia',
    'deuteranopia',
    'tritanopia',
    'accessibility testing',
    'a11y',
  ],
  openGraph: {
    title: 'Color Blindness Simulator | Design Accessibility Tool',
    description:
      'Test your designs for color vision deficiency. Simulate 8 types of color blindness.',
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

export default function ColorBlindnessPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Color Blindness Simulator',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Simulate how your designs look to people with different types of color blindness.',
    featureList: [
      'Simulate 8 types of color blindness',
      'Upload JPG, PNG, WebP images',
      'Side-by-side comparison',
      'Download simulated images',
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <ColorBlindnessClient />
      </section>
    </div>
  );
}
