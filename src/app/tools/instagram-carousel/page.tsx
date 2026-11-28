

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
                summary="Instagram Carousel Maker arranges your photos across a row of slides and exports each slide as a numbered JPG inside a ZIP file. It offers 1080x1080, 1080x1350 and 1080x566 pixel formats with grid, panorama, collage and freeform layouts, rendered in your browser."
                steps={[
                    'Add photos in the Assets tab.',
                    'Open Layout to choose the slide size, layout mode, background color and slide count.',
                    'Drag images on the canvas, then adjust scale, rotation or layer order for the selected one.',
                    'Open Export and press Export Carousel.',
                ]}
                questions={[
                    {
                        question: 'How do I make a panorama that continues across slides?',
                        answer: 'Choose Panorama (Seamless). The first image is scaled to cover 2 to 20 slides, with the count based on how wide it is. Because every slide is cut from the same canvas, edges line up when someone swipes through the post.',
                    },
                    {
                        question: 'How many slides can I export?',
                        answer: 'Up to 20. In Grid mode the slide count follows the number of images, one per slide, with an optional gap of 0 to 100 pixels around each. In the other modes you can add or remove slides with the plus and minus buttons.',
                    },
                ]}
            />
        </>
    );
}
