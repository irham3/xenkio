

import type { Metadata } from 'next';
import { InstagramCarouselClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';


export const metadata: Metadata = {
    title: 'Collage Maker | Instagram Carousel Maker',
    description: 'Make Instagram carousels in your browser with grid, panorama, collage or freeform layouts, exported as JPG slides in a ZIP file.',
    keywords: ['instagram carousel', 'seamless scroll', 'panorama maker', 'scrl alternative', 'instagram design', 'content creator tools'],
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
        "description": "Arrange photos across Instagram slides and export each slide as a JPG in a ZIP file.",
        "featureList": [
            "Panoramic canvas up to 20 slides",
            "Automatic slicing into numbered JPG slides",
            "Drag to position images, with front and back layer controls",
            "1080 pixel wide ZIP export"
        ]
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
                {/* Feature UI (Client Component) */}
                <InstagramCarouselClient />
            </div>
            <ToolGuide
                title="What does the Instagram Carousel Maker create?"
                summary="Instagram Carousel Maker arranges your photos across slides and exports numbered JPGs in a ZIP, at 1080x1080, 1080x1350 or 1080x566 pixels, rendered in your browser."
                questions={[
                    {
                        question: 'How many slides can I export?',
                        answer: 'Up to 20. Grid mode makes one slide per image, with an optional 0 to 100 pixel gap. Other modes let you add or remove slides.',
                    },
                    {
                        question: 'How do I make a panorama across slides?',
                        answer: 'Panorama (Seamless) scales the first image to cover 2 to 20 slides, based on its width, so edges line up when someone swipes.',
                    },
                ]}
            />
        </>
    );
}
