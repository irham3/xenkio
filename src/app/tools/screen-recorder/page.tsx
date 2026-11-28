import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ScreenRecorderClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'screen-recorder';

export const metadata: Metadata = {
    title: 'Screen Recorder | Free Online, No Upload Required',
    description: 'Record your screen, window, or browser tab directly in your browser. Include microphone and system audio. No installation, no upload, 100% private.',
    keywords: [
        'screen recorder',
        'screen recorder online',
        'free screen recorder',
        'screen recording tool',
        'record screen online',
        'browser screen recorder',
        'screen capture',
        'screen record no install',
        'rekam layar online',
        'screen recorder gratis',
    ],
};

export default function ScreenRecorderPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Screen Recorder',
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Record entire screen, window, or browser tab',
            'Include microphone audio',
            'Include system audio',
            'Pause and resume recording',
            'WebM and MP4 output formats',
            'Adjustable video quality (1-5 Mbps)',
            'No server upload | 100% client-side',
            'Instant download, no watermarks',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD is safe
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <ScreenRecorderClient />
            </section>

            {/* SEO Content */}
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-12 sm:px-8">
                    <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-gray-600">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Browser limits</h2>
                        <p>Mobile browsers and some older browsers cannot record the screen.</p>
                        <p>System audio depends on your browser and the source you share, and recording continues without it.</p>
                        <p>If the browser cannot record the format you pick, it saves the other one.</p>
                        <p>Download the file before you close the page, because the recording is not saved anywhere else.</p>
                    </div>
                </div>
            </section>
        </div>
    );
}
