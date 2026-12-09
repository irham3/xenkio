import type { Metadata } from 'next';
import { InstagramCarouselClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Collage Maker | Instagram Carousel Maker',
    description:
        'Make Instagram carousels in your browser with grid, panorama, collage or freeform layouts, exported as JPG slides you download one by one or as a ZIP.',
    keywords: [
        'instagram carousel',
        'seamless scroll',
        'panorama maker',
        'scrl alternative',
        'instagram design',
        'content creator tools',
    ],
};

export default function InstagramCarouselPage() {
    return (
        <ToolPage
            slug="instagram-carousel"
            name="Collage Maker"
            category="DesignApplication"
            description="Arrange photos across Instagram slides and export each slide as a JPG, one by one or as a ZIP."
            features={[
                'Panoramic canvas up to 20 slides',
                'Automatic slicing into numbered JPG slides',
                'Drag to position images, with front and back layer controls',
                '1080 pixel wide ZIP export',
            ]}
            tool={<InstagramCarouselClient />}
        >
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
        </ToolPage>
    );
}
