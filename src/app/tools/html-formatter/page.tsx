import { Metadata } from 'next';
import { HtmlFormatter } from '@/features/html-formatter/components/html-formatter';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'HTML Formatter & Beautifier',
    description:
        'Format, beautify, and minify HTML code instantly. Free online tool with customizable indentation and attribute wrapping. No signup required.',
    keywords: [
        'html formatter',
        'html beautifier',
        'html prettifier',
        'format html online',
        'beautify html',
        'html minifier',
        'html code formatter',
        'pretty print html',
        'html indentation',
    ],
};

export default function HtmlFormatterPage() {
    return (
        <ToolPage
            slug="html-formatter"
            name="HTML Formatter"
            category="UtilitiesApplication"
            description="Format, beautify, and minify HTML code instantly. Free online tool with customizable indentation."
            features={['Beautify HTML', 'Minify HTML', 'Custom indentation', 'Attribute wrapping']}
            tool={<HtmlFormatter />}
        >
            {/* SEO Content */}
            <GuideSection title="What stays unchanged">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Minify removes comments and collapses whitespace.</li>
                    <li>It leaves the contents of pre, code, textarea, script and style elements as written.</li>
                    <li>The tag warning only finds unclosed or unmatched tags; it is not a full validator.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
