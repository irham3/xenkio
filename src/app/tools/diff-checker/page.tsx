import { Metadata } from 'next';
import DiffCheckerClient from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Diff Checker | Online Text Comparison Tool',
    description:
        'Compare two texts and highlight differences instantly. Supports character, word, and line-by-line comparison with split and unified views.',
    keywords: [
        'diff checker',
        'text comparison',
        'compare text',
        'diff tool',
        'text diff',
        'online diff',
        'compare files',
        'difference checker',
    ],
};

export default function DiffCheckerPage() {
    return (
        <ToolPage
            slug="diff-checker"
            name="Diff Checker"
            category="UtilitiesApplication"
            description="Compare two texts and highlight differences instantly. Supports character, word, and line-by-line comparison."
            features={['Compare text/code', 'Split/Unified view', 'Ignore case/whitespace', 'Highlight differences']}
            tool={<DiffCheckerClient />}
        >
            <GuideSection title="Comparison limits">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Large, very different texts stop after 5 seconds, so compare them by lines.</li>
                    <li>Ignoring case or whitespace changes only the matching, not the text shown.</li>
                    <li>
                        <strong className="font-semibold text-ink">Copied diffs</strong> mark changed lines with + and
                        -, and inline edits as{' '}
                        <code className="rounded bg-gray-100 px-1 font-mono text-xs">[-old-]{'{+new+}'}</code>.
                    </li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
