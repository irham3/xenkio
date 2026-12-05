import { Metadata } from 'next';
import { LinebreakSwapTool } from '@/features/linebreak-swap/components/linebreak-swap-tool';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Linebreak Swap: Spaces to Newlines and Back',
    description:
        'Convert whitespace to line breaks or join lines into a single line. Swap spaces and tabs with newlines instantly. Free online text converter.',
    keywords: [
        'space to newline',
        'newline to space',
        'line break converter',
        'whitespace to newline',
        'join lines',
        'split lines',
        'text converter',
    ],
};

export default function LinebreakSwapPage() {
    return (
        <ToolPage
            slug="linebreak-swap"
            name="Linebreak Swap"
            category="UtilitiesApplication"
            description="Convert whitespace to line breaks or join lines into a single line instantly."
            features={[
                'Replace spaces and tabs with newlines',
                'Replace newlines with spaces',
                'Split inline text into separate lines',
                'Join multiple lines into one line',
            ]}
            tool={<LinebreakSwapTool />}
        />
    );
}
