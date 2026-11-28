import { Metadata } from 'next';
import { Suspense } from 'react';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import RunningTextClient from './client';

const slug = 'running-text';

export const metadata: Metadata = {
    title: 'Running Text / Marquee Display',
    description:
        'Create animated scrolling running text with strobe effects, blink mode, custom colors, speed controls, and fullscreen display. Free and browser-based.',
    keywords: [
        'running text',
        'marquee text',
        'scrolling text',
        'strobe effect',
        'ambulance light effect',
        'blinking text',
        'fullscreen text display',
        'led marquee online',
        'animated text generator',
        'running text display',
    ],
    openGraph: {
        title: 'Running Text / Marquee Display | Xenkio',
        description:
            'Animated scrolling text with strobe, blink, and fullscreen modes. Fully customizable.',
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
};

export default function RunningTextPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Running Text',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Animated scrolling text (left/right)',
            'Strobe presets and custom colors, limited to under three flashes per second',
            'Blink effect (slow, medium, fast)',
            'Fullscreen display mode',
            'Pause control and reduced-motion support',
            'Shareable settings link',
            'Custom text & background colors',
            'Adjustable speed and font size',
            'Multiple font families',
            'Custom separator between repetitions',
        ],
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <Suspense fallback={null}>
                <RunningTextClient />
            </Suspense>
        </div>
    );
}
