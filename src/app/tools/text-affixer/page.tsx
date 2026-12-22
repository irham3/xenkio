import { Metadata } from 'next';
import { TextAffixerTool } from '@/features/text-affixer/components/text-affixer-tool';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Text Affixer | Add Prefixes & Suffixes Online',
    description:
        'Add prefixes and suffixes to each line or an entire text block instantly. Free online text affixer tool with client-side processing.',
    keywords: [
        'text affixer',
        'add prefix to text',
        'add suffix to text',
        'prefix suffix tool',
        'add text to each line',
        'line prefixer',
        'line suffixer',
    ],
};

export default function TextAffixerPage() {
    return (
        <ToolPage
            slug="text-affixer"
            name="Text Affixer"
            category="UtilitiesApplication"
            description="Add prefixes and suffixes to each line or an entire text block instantly."
            features={[
                'Add prefix to each line',
                'Add suffix to each line',
                'Wrap entire text blocks',
                'Skip empty lines',
                'Copy generated output',
            ]}
            tool={<TextAffixerTool />}
        >
            <GuideSection title="How lines are counted">
                <p>With skip empty lines on, lines that hold only spaces stay unchanged.</p>
                <p>A line break at the very end of the input does not count as an extra line.</p>
            </GuideSection>
        </ToolPage>
    );
}
