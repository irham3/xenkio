import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { ScreenRulerClient } from './client';

const slug = 'screen-ruler';

export const metadata: Metadata = {
    title: 'Screen Ruler | Measure Objects in Screenshots Online',
    description:
        'Measure screenshots or screen captures with line and box rulers, real-world calibration and export. Everything runs in your browser.',
    keywords: [
        'screen ruler',
        'screen measurement tool',
        'measure object in screenshot',
        'pixel ruler online',
        'image measurement tool',
        'browser ruler',
        'calibrated ruler online',
        'screenshot measurement',
    ],
    openGraph: {
        title: 'Screen Ruler',
        description:
            'Capture, upload, or paste a screenshot and measure objects with pixel rulers, calibration, and exportable overlays.',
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
        title: 'Screen Ruler | Free Online Tool',
        description:
            'Measure distances, boxes, and object sizes in screenshots locally in your browser.',
        images: ['/og-image.jpg'],
    },
};

export default function ScreenRulerPage() {
    const tool = TOOLS.find((item) => item.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Screen Ruler',
        applicationCategory: 'DesignApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Capture a screen, window, or browser tab',
            'Upload or paste screenshots and images',
            'Measure straight-line distance in pixels',
            'Measure object width, height, and area with boxes',
            'Calibrate measurements to millimeters, centimeters, or inches',
            'Export the image with measurement overlays',
            'No server upload, all processing happens in the browser',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD is safe
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <ScreenRulerClient />
            </section>

            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
                    <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-gray-600">
                        <h2 className="text-xl font-semibold text-ink">Accuracy and calibration</h2>
                        <p>Measurements are based on the pixels of the source image, so zooming does not change them.</p>
                        <p>Millimeters, centimeters and inches apply only after you draw a reference line of known length.</p>
                        <p>Perspective in photos distorts distances, so pick a reference on the same plane as the object.</p>
                        <p>Export downloads a PNG with the measurements drawn on it.</p>
                    </div>
                </div>
            </section>
        </div>
    );
}
