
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
                summary="UUID Collision Calculator estimates the probability that at least two randomly generated identifiers are identical. Choose UUID v4, UUID v7, ULID, a NanoID length or a custom bit size, then enter how many IDs you create. It reports the probability, a risk level and the counts that reach set thresholds."
                steps={[
                    "Select an identifier type, or choose Custom and set the entropy bits.",
                    "Enter the number of IDs or drag the logarithmic slider.",
                    "Read the collision probability and risk level.",
                    "Compare the one in a million, 1% and 50% counts.",
                ]}
                questions={[
                    {
                        question: "What formula does it use?",
                        answer: "It applies the birthday problem, P = 1 - e^(-n(n-1)/2N), where n is the number of IDs and N is 2 to the power of the random bits. Up to 100,000 IDs it multiplies the exact product instead of using the approximation.",
                    },
                    {
                        question: "How many UUID v4 values before a collision is likely?",
                        answer: "A UUID v4 has 122 random bits, so about 2.7 quintillion values (2.7 × 10^18) must be generated to reach a 50% chance of any duplicate. This assumes a sound random number source.",
                    },
                    {
                        question: "How should I read the result for UUID v7 or ULID?",
                        answer: "Their timestamps separate IDs made at different times, so enter the number created within a single millisecond. The calculator uses 74 random bits for UUID v7 and 80 for ULID. Custom sizes range from 8 to 256 bits.",
                    },
                ]}
            />
        </>
    );
}
