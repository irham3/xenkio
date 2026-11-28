import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { QrGeneratorClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'qr-code-generator';

export const metadata: Metadata = {
    title: 'QR Code Generator - Create Custom QR Codes for Free',
    description: 'Create custom QR codes with logos, colors, and multiple export formats including PNG, and SVG. 100% free and secure.',
    openGraph: {
        title: 'QR Code Generator | Xenkio',
        description: 'Professional QR code generator with customization options.',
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

export default function QrGeneratorPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "QR Code Generator",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Custom colors and logos",
            "High resolution download",
            "Multiple formats (PNG, SVG)",
            "Free to use"
        ]
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            {/* Feature UI (Client Component) */}
            <QrGeneratorClient />
        </div>
    );
}
