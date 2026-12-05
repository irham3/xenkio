import { Metadata } from 'next';
import { CssMinifier } from '@/features/css-minifier/components/css-minifier';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'CSS Minifier & Beautifier',
    description:
        'Minify and beautify CSS code instantly. Free online tool that removes comments, whitespace, and optimizes your stylesheets for production. No signup required.',
    keywords: [
        'css minifier',
        'css compressor',
        'minify css online',
        'css beautifier',
        'css formatter',
        'compress css',
        'optimize css',
        'reduce css file size',
    ],
};

export default function CssMinifierPage() {
    return (
        <ToolPage
            slug="css-minifier"
            name="CSS Minifier"
            category="UtilitiesApplication"
            description="Minify and beautify CSS code instantly. Free online tool that removes comments and whitespace."
            features={['Minify CSS', 'Beautify CSS', 'Remove comments', 'Compression statistics']}
            tool={<CssMinifier />}
        >
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">What minifying removes</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    <strong className="font-semibold text-ink">Comments</strong> are stripped, except
                                    license comments that start with{' '}
                                    <code className="rounded bg-gray-100 px-1 font-mono text-xs">{'/*!'}</code>.
                                </li>
                                <li>
                                    <strong className="font-semibold text-ink">Whitespace</strong> such as spaces, new
                                    lines and tabs is removed where CSS syntax does not need it.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
