import { Metadata } from 'next';
import { TextReplaceTool } from '@/features/text-replace/components/text-replace-tool';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Text Replace | Find and Replace Text Online',
    description:
        'Find and replace text instantly. Supports plain text and regex patterns, case-sensitive matching, and replace all. Free online text replace tool.',
    keywords: [
        'text replace',
        'find and replace',
        'text search replace',
        'regex replace',
        'string replace',
        'bulk text replace',
    ],
};

export default function TextReplacePage() {
    return (
        <ToolPage
            slug="text-replace"
            name="Text Replace"
            category="UtilitiesApplication"
            description="Find and replace text with plain text or regex patterns. Supports case-sensitive matching and replace all."
            features={[
                'Find and Replace',
                'Regex Support',
                'Case Sensitive',
                'Replace All',
                'Capture Group References',
            ]}
            tool={<TextReplaceTool />}
        >
            {/* SEO Content */}
            <GuideSection title="Matching rules">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Plain text mode inserts the replacement exactly as typed.</li>
                    <li>
                        <strong className="font-semibold text-ink">Regex mode</strong> uses JavaScript regular
                        expression syntax.
                    </li>
                    <li>
                        Use <code>$1</code> or <code>$&amp;</code> in the replacement to reuse matched groups, and{' '}
                        <code>\n</code> or <code>\t</code> for line breaks and tabs.
                    </li>
                    <li>
                        In regex mode, <code>^</code> and <code>$</code> match at every line break.
                    </li>
                    <li>A pattern that runs longer than 5 seconds is stopped.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
