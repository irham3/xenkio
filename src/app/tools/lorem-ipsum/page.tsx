import { Metadata } from 'next';
import { LoremIpsumTool } from '@/features/lorem-ipsum/components/lorem-ipsum-tool';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Lorem Ipsum Generator',
    description:
        'Generate lorem ipsum placeholder text in paragraphs, sentences, or words. Customize length and format for your design and development projects.',
    keywords: [
        'lorem ipsum generator',
        'placeholder text',
        'dummy text',
        'lorem ipsum',
        'filler text',
        'text generator',
    ],
};

export default function LoremIpsumPage() {
    return (
        <ToolPage
            slug="lorem-ipsum"
            name="Lorem Ipsum Generator"
            category="UtilitiesApplication"
            description="Generate lorem ipsum placeholder text in paragraphs, sentences, or words."
            features={[
                'Paragraphs',
                'Sentences',
                'Words',
                'Custom Length',
                'Start with Lorem Ipsum',
                'Copy to Clipboard',
            ]}
            tool={<LoremIpsumTool />}
        />
    );
}
