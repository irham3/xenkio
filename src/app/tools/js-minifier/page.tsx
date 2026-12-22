import { Metadata } from 'next';
import { JsMinifier } from '@/features/js-minifier/components/js-minifier';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'JavaScript Minifier & Beautifier',
    description:
        'Minify and beautify JavaScript code instantly. Free online tool that removes comments and whitespace without renaming your variables. No signup required.',
    keywords: [
        'javascript minifier',
        'js compressor',
        'minify javascript online',
        'js beautifier',
        'js formatter',
        'compress javascript',
        'optimize javascript',
        'reduce js file size',
    ],
};

export default function JsMinifierPage() {
    return (
        <ToolPage
            slug="js-minifier"
            name="JavaScript Minifier"
            category="UtilitiesApplication"
            description="Minify and beautify JavaScript code instantly. Free online tool that removes comments and whitespace."
            features={['Minify JavaScript', 'Beautify JavaScript', 'Remove comments', 'Compression statistics']}
            tool={<JsMinifier />}
        >
            {/* SEO Content */}
            <GuideSection title="What minifying changes">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Comments are removed, except license comments (/*!, @license, @preserve).</li>
                    <li>Variable names are not changed.</li>
                    <li>Strings, template literals and regular expressions are left untouched.</li>
                    <li>Line breaks that automatic semicolon insertion depends on are kept.</li>
                    <li>Only plain JavaScript is supported, not JSX or TypeScript.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
