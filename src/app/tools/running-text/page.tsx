import { Metadata } from 'next';
import { Suspense } from 'react';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import RunningTextClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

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
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                <Suspense fallback={null}>
                    <RunningTextClient />
                </Suspense>
            </div>
            <ToolGuide
                title="What is the Running Text display for?"
                summary="Running Text turns your message into a fullscreen scrolling sign with adjustable colours, speed, size and effects. Settings are remembered on your device and can be shared as a link."
                questions={[
                    {
                        question: "Are the flashing effects safe?",
                        answer: "Flashing stays under three per second, but may still bother sensitive viewers. Saved or shared settings need confirmation to flash, and reduced-motion systems start paused.",
                    },
                    {
                        question: "Can several screens scroll in step?",
                        answer: "Yes, with Multi-Device Sync, a set start time and the shared link, if settings and screen widths match and clocks are accurate.",
                    },
                ]}
            />
        </>
    );
}
