

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { FaviconGeneratorClient } from './client';

const slug = 'favicon-generator';

export const metadata: Metadata = {
    title: 'Favicon Generator',
    description: 'Free online favicon generator. Convert any image to favicon.ico, Apple touch icons, and Android chrome icons instantly. Customize radius and padding.',
    openGraph: {
        title: 'Favicon Generator | Xenkio',
        description: 'Create professional favicons for your website from any image instantly.',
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

export default function FaviconGeneratorPage() {
    const tool = TOOLS.find(t => t.href.includes(slug));

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Favicon Generator",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Convert PNG/JPG/SVG to ICO",
            "Generate Apple Touch Icons",
            "Generate Android Chrome Icons",
            "Custom border radius and padding",
            "Download full set as ZIP",
            "Secure client-side generation"
        ]
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            {/* Feature UI (Client Component) */}
            <FaviconGeneratorClient />
        </div>
    );
}
