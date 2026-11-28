import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TOOLS } from '@/data/tools';
import { AspectRatioCalculatorClient } from './client';

const slug = 'aspect-ratio-calculator';

export const metadata: Metadata = {
    title: 'Aspect Ratio Calculator for Images and Video',
    description:
        'Calculate aspect ratios, simplify dimensions, and resize images or videos while preserving proportions. Includes common presets and CSS aspect-ratio output.',
    keywords: [
        'aspect ratio calculator',
        'image ratio calculator',
        'video aspect ratio',
        'resize image ratio',
        'calculate missing width height',
        'css aspect ratio',
        '16:9 calculator',
        '9:16 calculator',
    ],
    openGraph: {
        title: 'Aspect Ratio Calculator',
        description:
            'Simplify ratios and calculate resized dimensions for images, videos, thumbnails, and layouts.',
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

export default function AspectRatioCalculatorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Aspect Ratio Calculator',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Simplify width and height into the smallest ratio',
            'Calculate missing width or height while preserving aspect ratio',
            'Common image, video, and social media presets',
            'CSS aspect-ratio and padding fallback output',
            'Copy dimensions and ratio values instantly',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <AspectRatioCalculatorClient />
            </section>

      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">How the ratio works</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>The ratio is width and height divided by their largest common divisor, so 1920 x 1080 becomes 16:9.</li>
                <li>New height is the new width divided by the ratio, and new width is the new height multiplied by it.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
        </div>
    );
}
