import { Metadata } from 'next';
import CssTriangleClient from './client';

export const metadata: Metadata = {
  title: 'CSS Triangle Generator',
  description: 'Create CSS triangles and arrows without images. Choose direction, size, and color with live preview and instant CSS code export.',
  keywords: ['css triangle', 'css triangle generator', 'css arrow', 'border triangle', 'css shapes', 'triangle maker', 'css border trick'],
  openGraph: {
    title: 'CSS Triangle Generator | Free Online Triangle Maker',
    description: 'Create CSS triangles and arrows without images. Copy CSS code instantly.',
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

export default function CssTrianglePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "CSS Triangle Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Create CSS triangles and arrows without images. Choose direction, size, and color with live preview.",
    "featureList": [
      "8 triangle directions",
      "Custom width and height",
      "Color picker with presets",
      "Live preview",
      "CSS code export"
    ]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <CssTriangleClient />
      </section>
    </div>
  );
}
