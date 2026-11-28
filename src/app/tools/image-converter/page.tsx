

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { ImageConverterClient } from './client';

const slug = 'image-converter';

export const metadata: Metadata = {
    title: 'Image Converter',
    description: 'Free online image converter. Convert images between JPG, PNG, WebP, and BMP formats. Batch processing and client-side privacy.',
    openGraph: {
        title: 'Image Converter | Xenkio',
        description: 'Convert between JPG, PNG, WebP, GIF, and other formats instantly.',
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

export default function ImageConverterPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Image Converter",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Convert JPG/PNG/WebP/BMP/ICO",
            "Batch processing",
            "Custom quality settings",
            "Secure client-side conversion"
        ]
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            {/* Feature UI (Client Component) */}
            <ImageConverterClient />
        </div>
    );
}
