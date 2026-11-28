
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import UUIDCollisionClient from './client';

const slug = 'uuid-collision-calculator';

export const metadata: Metadata = {
    title: 'UUID Collision Probability Calculator',
    description: 'Calculate the chance of a collision for UUID, ULID, NanoID or any random identifier using the birthday problem formula.',
    keywords: [
        'uuid collision probability',
        'birthday problem calculator',
        'uuid uniqueness',
        'nanoid collision',
        'ulid collision',
        'unique id birthday paradox',
        'hash collision probability',
        'identifier space calculator',
    ],
    openGraph: {
        title: 'UUID Collision Probability Calculator',
        description: 'Instantly calculate collision probability for UUID, ULID, NanoID, and custom identifiers using the Birthday Problem.',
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

export default function UUIDCollisionPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'UUID Collision Probability Calculator',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'UUID v4, v7, ULID, NanoID support',
            'Birthday Problem formula',
            'Logarithmic ID count slider',
            'Risk level visualization',
            'Safe count thresholds',
            '100% client-side — no data sent to server',
        ],
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Feature UI */}
            <UUIDCollisionClient />
        </div>
    );
}
