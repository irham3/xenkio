import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { NormalizePdfClient } from './client';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
    title: 'Normalize PDF Page Size - Standardize Scanned Documents | Xenkio',
    description: 'Standardize all PDF pages to a uniform size (e.g., A4) online for free. Perfect for scanned documents with uneven page dimensions. No upload required.',
    keywords: ['normalize pdf', 'standardize pdf size', 'resize pdf pages', 'uniform pdf pages', 'fix uneven scanned pdf', 'a4 pdf converter', 'free pdf tools'],
    openGraph: {
        title: 'Normalize PDF Page Size - Standardize Scanned Documents | Xenkio',
        description: 'Standardize all PDF pages to a uniform size instantly in your browser. No upload needed.',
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
        title: 'Normalize PDF Page Size - Standardize Scanned Documents | Xenkio',
        description: 'Standardize all PDF pages to a uniform size instantly in your browser. No upload needed.',
        images: ['/og-image.jpg'],
    },
};

export default function NormalizePdfPage() {
    const tool = TOOLS.find(t => t.href === '/tools/normalize-pdf');

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Normalize PDF Size",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Standardize PDF page sizes",
            "A4, Letter, F4 presets",
            "Fit or center content",
            "Batch process all pages",
            "100% local processing"
        ]
    };

    return (
        <div className="container mx-auto px-4 py-12 max-w-6xl">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            {/* Tool Header */}
            <div className="text-center mb-12">
                <h1 className="text-4xl font-extrabold text-gray-900 mb-4">{tool.title}</h1>
                <p className="text-xl text-gray-600 max-w-2xl mx-auto">{tool.description}</p>
            </div>

            {/* Feature UI (Client Component) */}
            <NormalizePdfClient />
        </div>
    );
}
