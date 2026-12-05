import { Metadata } from 'next';
import { JsMinifier } from '@/features/js-minifier/components/js-minifier';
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
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
                    <div className="space-y-4 border-t border-gray-200 pt-12">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">What minifying changes</h2>
                        <ul className="max-w-2xl list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
                            <li>Comments are removed, except license comments (/*!, @license, @preserve).</li>
                            <li>Variable names are not changed.</li>
                            <li>Strings, template literals and regular expressions are left untouched.</li>
                            <li>Line breaks that automatic semicolon insertion depends on are kept.</li>
                            <li>Only plain JavaScript is supported, not JSX or TypeScript.</li>
                        </ul>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
