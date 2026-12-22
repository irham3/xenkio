import { Metadata } from 'next';
import { BinaryConverterTool } from '@/features/binary-converter/components/binary-converter-tool';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Binary Converter | Text to Binary & Binary to Text',
    description:
        'Convert text to binary code or decode binary strings back to readable text instantly. Supports UTF-8 text, emoji, and space, dash, or continuous binary formats.',
    keywords: [
        'binary converter',
        'text to binary',
        'binary to text',
        'binary decoder',
        'binary encoder',
        'ascii to binary',
        'binary code translator',
        'utf-8 binary converter',
    ],
};

export default function BinaryConverterPage() {
    return (
        <ToolPage
            slug="binary-converter"
            name="Binary Converter"
            category="UtilitiesApplication"
            description="Convert text to binary code or decode binary strings back to readable UTF-8 text."
            features={[
                'Text to binary conversion',
                'Binary to text decoding',
                'UTF-8 and emoji support',
                'Space, dash, and continuous binary formats',
                'Client-side conversion',
            ]}
            tool={<BinaryConverterTool />}
        >
            <GuideSection title="How conversion works">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        Each UTF-8 byte becomes an 8-bit group, such as{' '}
                        <code className="rounded bg-gray-100 px-1 font-mono text-xs">01000001</code> for A.
                    </li>
                    <li>Accented characters and emoji take more than one byte.</li>
                    <li>Decoding accepts groups split by spaces, dashes or new lines, or one continuous string.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
