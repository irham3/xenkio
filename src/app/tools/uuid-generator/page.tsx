import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import UUIDGeneratorClient from './client';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'UUID/GUID Generator: v4, v7 and More',
    description:
        'Generate secure and RFC-compliant UUIDs (v1, v3, v4, v5, v6, v7). Supports bulk generation, custom formatting, and deterministic IDs.',
    keywords: [
        'uuid generator',
        'guid generator',
        'uuid v7 generator',
        'uuid v6 generator',
        'uuid v4',
        'rfc 4122',
        'bulk uuid online',
        'uuid tool',
    ],
};

export default function UUIDGeneratorPage() {
    return (
        <ToolPage
            slug="uuid-generator"
            name="UUID Generator"
            category="DeveloperApplication"
            features={[
                'UUID v1, v3, v4, v5, v6 and v7',
                'Bulk generation (up to 50)',
                'Uppercase formatting',
                'Raw (no-hyphen) format',
                'History tracking',
            ]}
            tool={<UUIDGeneratorClient />}
        >
            <ToolGuide
                title="What does the UUID Generator create?"
                summary="UUID Generator creates version 1, 3, 4, 5, 6 and 7 UUIDs in your browser: batches up to 50, or one repeatable v3 or v5 value from a namespace and name."
                questions={[
                    {
                        question: 'Which version should I use?',
                        answer: 'Version 4 is random and general purpose. Version 7 starts with a millisecond timestamp, so values sort by creation time and tend to index well.',
                    },
                    {
                        question: 'Are generated UUIDs recorded?',
                        answer: "The latest 50 are kept in your browser's local storage with version and time, not uploaded. The clear button removes them.",
                    },
                ]}
            />
        </ToolPage>
    );
}
