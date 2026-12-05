import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import UUIDCollisionClient from './client';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'UUID Collision Probability Calculator',
    description:
        'Calculate the chance of a collision for UUID, ULID, NanoID or any random identifier using the birthday problem formula.',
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
    return (
        <ToolPage
            slug="uuid-collision-calculator"
            name="UUID Collision Probability Calculator"
            category="DeveloperApplication"
            features={[
                'UUID v4, v7, ULID, NanoID support',
                'Birthday Problem formula',
                'Logarithmic ID count slider',
                'Risk level visualization',
                'Safe count thresholds',
                '100% client-side — no data sent to server',
            ]}
            tool={<UUIDCollisionClient />}
        >
            <ToolGuide
                title="What does the UUID collision calculator compute?"
                summary="UUID Collision Calculator takes an ID type (UUID v4, v7, ULID, NanoID or custom bits) and a count, and estimates the chance of at least one random duplicate."
                questions={[
                    {
                        question: 'How many UUID v4 values before a likely collision?',
                        answer: 'About 2.7 quintillion for a 50% chance, given 122 random bits and a sound random number source.',
                    },
                    {
                        question: 'How do I read UUID v7 or ULID results?',
                        answer: 'Enter the number created within one millisecond, since timestamps separate other IDs. It uses 74 random bits for v7 and 80 for ULID.',
                    },
                ]}
            />
        </ToolPage>
    );
}
