import { Metadata } from 'next';
import { BackgroundRemoverClient } from './client';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';

const slug = 'background-remover';

export const metadata: Metadata = {
    title: 'AI Background Remover',
    description: 'Remove image backgrounds instantly with AI. Free online background remover for JPG, PNG, and WebP images. High precision, no signup required.',
    openGraph: {
        title: 'Free AI Background Remover | Xenkio',
        description: 'Remove backgrounds from images instantly with AI. 100% free and secure.',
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

export default function BackgroundRemoverPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "AI Background Remover",
        "applicationCategory": "MultimediaApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Remove image backgrounds instantly with AI. Free online background remover for JPG, PNG, and WebP images.",
        "featureList": [
            "AI-powered precision",
            "Instant background removal",
            "Support for JPG, PNG, WebP",
            "100% Client-side privacy",
            "Download as transparent PNG"
        ]
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <BackgroundRemoverClient />
        </div>
    );
}
