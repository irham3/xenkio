import { Metadata } from 'next';
import { RegexTester } from '@/features/regex-tester/components/regex-tester';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Regex Tester and Debugger Online',
    description:
        'Test and debug JavaScript regular expressions with live matching, match highlighting, capture groups and replacement preview.',
    keywords: [
        'regex tester',
        'regular expression tester',
        'regex debugger',
        'regex validator',
        'pattern matching',
        'regex online',
        'javascript regex',
    ],
};

export default function RegexTesterPage() {
    return (
        <ToolPage
            slug="regex-tester"
            name="Regex Tester"
            category="UtilitiesApplication"
            description="Test and debug regular expressions with live matching and detailed match information."
            features={[
                'Live regex matching',
                'Match highlighting',
                'JavaScript regex flags',
                'Capture groups and replacement preview',
            ]}
            tool={<RegexTester />}
        >
            {/* SEO Content */}
            <GuideSection title="JavaScript regex flags">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">g</strong> finds every match instead of the first
                        one.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">i</strong> ignores letter case.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">m</strong> makes ^ and $ match at the start and end
                        of each line.
                    </li>
                </ul>
            </GuideSection>
            <GuideSection title="Limits">
                <p>Patterns use JavaScript syntax, so other engines may behave differently.</p>
                <p>A run stops after 3 seconds, which usually points to catastrophic backtracking.</p>
                <p>Counting stops at 1,000 matches, and the list shows the first 50.</p>
            </GuideSection>
        </ToolPage>
    );
}
