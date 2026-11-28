

import type { Metadata } from 'next';
import { InstagramCarouselClient } from './client';


export const metadata: Metadata = {
    title: 'Collage Maker | Instagram Carousel Maker',
    description: 'Design stunning, seamless panoramic carousels for Instagram. The ultimate free tool to create continuous, swipeable layouts that wow your audience.',
    keywords: ['instagram carousel', 'seamless scroll', 'panorama maker', 'scrl alternative', 'instagram design', 'content creator tools'],
    openGraph: {
        title: 'Collage Maker',
        description: 'Create premium seamless carousels for Instagram. Free, pro-level design tool.',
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

export default function InstagramCarouselPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Collage Maker",
        "applicationCategory": "DesignApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "The professional tool for creating seamless Instagram carousels. drag-and-drop, auto-slicing, and premium export quality.",
        "featureList": [
            "Seamless panoramic canvas",
            "Smart auto-slicing",
            "Drag & drop layer management",
            "High-fidelity export"
        ]
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            {/* Feature UI (Client Component) */}
            <InstagramCarouselClient />
        </div>
    );
}
