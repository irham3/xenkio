import { Metadata } from 'next';
import { Suspense } from 'react';
import RunningTextClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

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
    return (
        <ToolPage
            slug="running-text"
            name="Running Text"
            category="UtilitiesApplication"
            features={[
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
            ]}
            tool={
                <Suspense fallback={null}>
                    <RunningTextClient />
                </Suspense>
            }
        >
            <ToolGuide
                title="What is the Running Text display for?"
                summary="Running Text turns your message into a fullscreen scrolling sign with adjustable colours, speed, size and effects. Settings are remembered on your device and can be shared as a link."
                questions={[
                    {
                        question: 'Are the flashing effects safe?',
                        answer: 'Flashing stays under three per second, but may still bother sensitive viewers. Saved or shared settings need confirmation to flash, and reduced-motion systems start paused.',
                    },
                    {
                        question: 'Can several screens scroll in step?',
                        answer: 'Yes, with Multi-Device Sync, a set start time and the shared link, if settings and screen widths match and clocks are accurate.',
                    },
                ]}
            />
        </ToolPage>
    );
}
