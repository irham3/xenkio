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

            {/* Feature highlights */}
            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8">
                    <div className="grid gap-8 md:grid-cols-3">
                        {[
                            {
                                title: 'AI-Powered Detection',
                                body: 'The YuNet face detector scans the photo in tiles, so small and turned faces in group shots are found too. Drag over any face it misses to cover it by hand.',
                            },
                            {
                                title: 'Fully Private',
                                body: 'Your image never leaves the browser. All face detection and anonymization happens locally on your device.',
                            },
                            {
                                title: 'Full-Resolution Output',
                                body: 'Download the anonymized image at the original resolution as a lossless PNG file.',
                            },
                        ].map(({ title, body }) => (
                            <div key={title} className="space-y-2 border-t border-dashed border-gray-300 pt-4">
                                <h2 className="text-base font-semibold text-ink">{title}</h2>
                                <p className="text-sm leading-relaxed text-gray-600">{body}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* SEO content */}
            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8">
                    <div className="max-w-3xl space-y-12">
                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">
                                Why Anonymize Faces in Photos?
                            </h2>
                            <p className="text-gray-600 leading-relaxed">
                                Publishing photos on the web, in reports, or on social media without
                                consent can violate privacy laws such as GDPR. Blurring or
                                pixelating faces is the simplest way to protect the identity of
                                individuals who did not consent to being photographed or shared.
                            </p>
                            <p className="text-gray-600 leading-relaxed">
                                Journalists, researchers, event photographers, and content creators
                                regularly need to anonymize photos before publishing them. Our tool
                                makes this effortless — upload once, get a privacy-safe image in
                                seconds.
                            </p>
                        </div>

                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">
                                Blur vs. Pixelate — Which to Choose?
                            </h2>
                            <div className="grid md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <h3 className="font-semibold text-ink">Gaussian Blur</h3>
                                    <p className="text-gray-600 text-sm leading-relaxed">
                                        Applies a smooth, soft blur that obscures facial features
                                        while looking natural. Works well for news articles, social
                                        posts, and anywhere you want the anonymization to be subtle.
                                    </p>
                                </div>
                                <div className="space-y-3">
                                    <h3 className="font-semibold text-ink">Pixelate</h3>
                                    <p className="text-gray-600 text-sm leading-relaxed">
                                        Replaces face regions with large colored blocks. Gives a
                                        recognizable &quot;censored&quot; look often used in TV production and
                                        official documents.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">
                                How to Use the Face Anonymizer
                            </h2>
                            <ol className="space-y-4 list-decimal list-inside text-gray-600">
                                <li className="leading-relaxed">
                                    <strong className="text-ink">Upload your photo</strong> —
                                    drag and drop or click to select a JPG, PNG, or WebP file.
                                </li>
                                <li className="leading-relaxed">
                                    <strong className="text-ink">Faces are detected automatically</strong>{' '}
                                    — numbered bounding boxes appear on each face found.
                                </li>
                                <li className="leading-relaxed">
                                    <strong className="text-ink">Choose an effect</strong> —
                                    select Blur or Pixelate and adjust the intensity with the slider.
                                </li>
                                <li className="leading-relaxed">
                                    <strong className="text-ink">Pick which faces to anonymize</strong>{' '}
                                    — use &quot;All Faces&quot; to process everything, or switch to
                                    &quot;Selected&quot; and click individual face boxes to choose.
                                </li>
                                <li className="leading-relaxed">
                                    <strong className="text-ink">Download</strong> — save the
                                    full-resolution anonymized PNG to your device.
                                </li>
                            </ol>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
