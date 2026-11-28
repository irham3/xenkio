
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { SteganographyClient } from './client';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
    title: 'Image Steganography - Hide Text in Images Secretly',
    description: 'Hide confidential messages inside images invisibly using LSB steganography. Encode and decode secret data without visual traces. 100% Client-side.',
    keywords: ['image steganography', 'hide text in image', 'lsb steganography', 'secret message image', 'image encoder decoder'],
    openGraph: {
        title: 'Image Steganography | Xenkio',
        description: 'Hide secret messages in images securely.',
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

export default function SteganographyPage() {
    const tool = TOOLS.find(t => t.slug === 'image-steganography');

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Image Steganography",
        "applicationCategory": "SecurityApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Hide text in PNG images",
            "lsb algorithm (Least Significant Bit)",
            "Client-side processing",
            "Lossless encoding"
        ]
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <SteganographyClient />
        </div>
    );
}
