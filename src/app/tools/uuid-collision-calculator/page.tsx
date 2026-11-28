
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ToolGuide } from '@/components/tools/tool-guide';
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
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                {/* Feature UI */}
                <UUIDCollisionClient />
            </div>
            <ToolGuide
                title="What does the UUID collision calculator compute?"
                summary="UUID Collision Calculator takes an ID type (UUID v4, v7, ULID, NanoID or custom bits) and a count, and estimates the chance of at least one random duplicate."
                questions={[
                    {
                        question: "How many UUID v4 values before a likely collision?",
                        answer: "About 2.7 quintillion for a 50% chance, given 122 random bits and a sound random number source.",
                    },
                    {
                        question: "How do I read UUID v7 or ULID results?",
                        answer: "Enter the number created within one millisecond, since timestamps separate other IDs. It uses 74 random bits for v7 and 80 for ULID.",
                    },
                ]}
            />
        </>
    );
}
