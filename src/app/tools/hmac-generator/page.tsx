
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { HmacGeneratorClient } from './client';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
    title: 'HMAC Generator',
    description: 'Generate HMAC signatures (MD5, SHA256, SHA512) instantly. Secure, client-side tool for developers to debug API webhooks and verify data integrity.',
    keywords: ['hmac generator', 'hmac sha256', 'hmac md5', 'hmac online', 'jwt signature', 'api security tool'],
    openGraph: {
        title: 'HMAC Generator | Xenkio',
        description: 'Secure, instant HMAC generation for developers.',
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

export default function HmacGeneratorPage() {
    const tool = TOOLS.find(t => t.slug === 'hmac-generator');

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "HMAC Generator",
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Support for MD5, SHA-1, SHA-2, SHA3-256 and RIPEMD-160",
            "Text, hex or Base64 secret keys",
            "Signature verification",
            "Hex and Base64 output",
            "Client-side processing (Secure)",
            "Instant results"
        ]
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <HmacGeneratorClient />
        </div>
    );
}
