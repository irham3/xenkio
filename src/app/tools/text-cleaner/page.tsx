import { Metadata } from 'next';
import { TextCleanerTool } from '@/features/text-cleaner/components/text-cleaner-tool';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Text Cleaner: Remove Extra Spaces',
    description:
        'Clean up messy text instantly. Remove extra spaces, duplicate lines, blank lines, and trailing whitespace. Free online text cleaner tool.',
    keywords: [
        'text cleaner',
        'remove extra spaces',
        'remove duplicate lines',
        'remove blank lines',
        'clean text',
        'text formatter',
        'whitespace remover',
    ],
};

export default function TextCleanerPage() {
    return (
        <ToolPage
            slug="text-cleaner"
            name="Text Cleaner"
            category="UtilitiesApplication"
            description="Remove extra spaces, duplicate lines, and clean up messy text."
            features={[
                'Trim Lines',
                'Remove Multiple Spaces',
                'Remove Blank Lines',
                'Remove Consecutive Duplicate Lines',
                'Remove Trailing Newlines',
                'Tabs to Spaces',
            ]}
            tool={<TextCleanerTool />}
        >
            {/* SEO Content */}
            <GuideSection title="What each option does">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">Multiple spaces</strong> also collapses runs of
                        non-breaking and ideographic spaces; tabs are handled separately.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">Blank lines</strong> includes lines that hold only
                        whitespace.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">Duplicate lines</strong> removes only repeats that
                        sit next to each other, not matches elsewhere in the text.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">Tabs to spaces</strong> replaces each tab with four
                        spaces.
                    </li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
