import { Metadata } from 'next';
import { FaceAnonymizerClient } from './client';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';

const slug = 'face-anonymizer';

export const metadata: Metadata = {
    title: 'Face Anonymizer',
    description:
        'Automatically detect and anonymize faces in photos. Apply blur or pixelate effect to all faces or only selected ones. 100% free, runs entirely in your browser.',
    keywords: [
        'face anonymizer',
        'blur faces online',
        'pixelate faces',
        'face blur tool',
        'anonymize photo',
        'hide face in photo',
        'face detection blur',
        'privacy photo tool',
        'online face blurring free',
    ],
    openGraph: {
        title: 'Face Anonymizer | Blur & Pixelate Faces Online — Xenkio',
        description:
            'Detect faces automatically and blur or pixelate them. Free, private, runs in your browser — no upload needed.',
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

export default function FaceAnonymizerPage() {
    const tool = TOOLS.find((t) => t.slug === slug);
    if (!tool) notFound();

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Face Anonymizer',
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description:
            'Automatically detect and anonymize faces in photos. Apply blur or pixelate effect to all faces or only selected ones. 100% free and private.',
        featureList: [
            'Automatic face detection',
            'Blur effect with adjustable intensity',
            'Pixelate effect with adjustable block size',
            'Apply to all or selected faces',
            '100% client-side — no server upload',
            'Full-resolution PNG download',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <FaceAnonymizerClient />
            </section>

            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto grid w-full max-w-[74rem] gap-8 px-4 text-sm leading-relaxed text-gray-600 sm:px-8 md:grid-cols-2">
                    <div className="space-y-3">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Check before publishing</h2>
                        <p>
                            A YuNet detector scans the photo in tiles to find small and turned faces. It can still miss
                            one, so drag over any face left uncovered.
                        </p>
                    </div>
                    <div className="space-y-3">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Blur or pixelate</h2>
                        <p>
                            Blur looks softer, while pixelate reads as clearly censored. A low intensity can leave a face
                            recognizable.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
