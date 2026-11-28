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
                title={'What is the Running Text display for?'}
                summary={'Running Text turns a message into a scrolling sign that fills your screen, with your choice of text and background colours, speed, size, direction, blinking and strobe effects. It runs in the browser, remembers your settings on the device and creates a link that reproduces them.'}
                steps={[
                    'Type your message in the Text field under Customize.',
                    'Set direction, speed, font size, colours and background mode.',
                    'Press the fullscreen button or the F key; Space pauses.',
                    'Use Share Config to copy a link with the same settings.',
                ]}
                questions={[
                    {
                        question: 'Can I show a sign that does not scroll?',
                        answer: 'Yes. Speed runs from 0 to 10, and 0 keeps the text still and wraps it across the screen. Font size ranges from 16 to 200 pixels, with sans-serif, monospace, serif and display fonts available in regular or bold.',
                    },
                    {
                        question: 'Are the flashing effects safe?',
                        answer: 'Strobe and swap intervals cannot go below 175 ms, which keeps flashing under three flashes per second. Saved or shared settings do not start flashing until you confirm, and the display starts paused if your system asks for reduced motion. Flashing may still bother sensitive viewers.',
                    },
                    {
                        question: 'How do I synchronise the text across several screens?',
                        answer: 'Turn on Multi-Device Sync, set a start time, then open the share link on the other devices. They scroll in step when they use the same settings and screen width and their clocks are accurate. A delay slider offsets a device by up to 10 seconds.',
                    },
                ]}
            />
        </>
    );
}
