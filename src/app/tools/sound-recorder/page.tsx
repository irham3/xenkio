import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { SoundRecorderClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'sound-recorder';

export const metadata: Metadata = {
    title: 'Sound Recorder | Free Online, No Upload Required',
    description: 'Record audio from your microphone directly in your browser. Pause, resume, and download as WebM or MP4. No installation, no upload, 100% private.',
    keywords: [
        'sound recorder',
        'voice recorder online',
        'audio recorder',
        'free voice recorder',
        'microphone recorder',
        'record audio online',
        'browser voice recorder',
        'audio recorder no install',
        'rekam suara online',
        'perekam suara gratis',
    ],
    openGraph: {
        title: 'Sound Recorder',
        description: 'Record audio from your microphone in the browser. No installation, no upload. 100% client-side and private.',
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
    twitter: {
        card: 'summary_large_image',
        title: 'Sound Recorder | Free Online Tool',
        description: 'Record your voice or audio in your browser. No upload, no watermarks.',
        images: ['/og-image.jpg'],
    },
};

export default function SoundRecorderPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Sound Recorder',
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Record audio from microphone',
            'Live audio level meter',
            'Pause and resume recording',
            'WebM (Opus) and MP4 (AAC) output formats',
            'Instant audio playback before download',
            'No server upload | 100% client-side',
            'No watermarks, no sign-up',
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
                <SoundRecorderClient />
            </section>

            {/* SEO Content */}
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-12 sm:px-8">
                    <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-gray-600">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Before you record</h2>
                        <p>Your browser asks for microphone permission when you start.</p>
                        <p>If the browser cannot record the format you pick, it saves the other one.</p>
                        <p>MP4 audio downloads as an .m4a file.</p>
                        <p>Download the file before you close the page, because the recording is not saved anywhere else.</p>
                    </div>
                </div>
            </section>
        </div>
    );
}
