import { Metadata } from 'next';
import { LineNumbererTool } from '@/features/line-numberer/components/line-numberer-tool';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Line Numberer | Add or Remove Line Numbers',
    description:
        'Add decimal, padded, alphabetic, roman, and bracketed prefixes to every line or remove copied line numbers from text and code snippets.',
    keywords: [
        'line numberer',
        'add line numbers',
        'remove line numbers',
        'strip line numbers',
        'number lines online',
        'code snippet cleaner',
        'text line numbering',
    ],
};

export default function LineNumbererPage() {
    return (
        <ToolPage
            slug="line-numberer"
            name="Line Numberer"
            category="UtilitiesApplication"
            description="Add decimal, padded, alphabetic, roman, and bracketed prefixes to every line or remove copied line numbers from text and code snippets."
            features={[
                'Add decimal, padded, alphabetic, roman, and bracketed prefixes to every line',
                'Remove common line number prefixes',
                'Clean code snippets copied from blogs',
                'Client-side text processing',
            ]}
            tool={<LineNumbererTool />}
        />
    );
}
