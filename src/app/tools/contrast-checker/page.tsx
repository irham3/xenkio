import { Metadata } from 'next';
import { ContrastCheckerTool } from '@/features/contrast-checker/components/contrast-checker-tool';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Color Contrast Checker',
    description:
        'Check color contrast ratio for WCAG 2.1 AA and AAA compliance. Ensure your text is readable and accessible for all users.',
    keywords: [
        'contrast checker',
        'wcag',
        'color contrast',
        'accessibility',
        'a11y',
        'contrast ratio',
        'web accessibility',
    ],
};

export default function ContrastCheckerPage() {
    return (
        <ToolPage
            slug="contrast-checker"
            name="Color Contrast Checker"
            category="UtilitiesApplication"
            description="Check color contrast ratios for WCAG 2.1 AA and AAA compliance. Ensure accessible color combinations for all users."
            features={[
                'WCAG 2.1 contrast ratio calculation',
                'AA and AAA compliance checking',
                'Live text preview',
                'Color suggestions for passing contrast',
            ]}
            tool={<ContrastCheckerTool />}
        >
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">WCAG 2.1 levels</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    <strong className="font-semibold text-ink">AA</strong> requires 4.5:1 for normal
                                    text and 3:1 for large text (18pt, or 14pt bold).
                                </li>
                                <li>
                                    <strong className="font-semibold text-ink">AAA</strong> requires 7:1 for normal text
                                    and 4.5:1 for large text.
                                </li>
                                <li>
                                    <strong className="font-semibold text-ink">Contrast ratio</strong> comes from the
                                    relative luminance of both colors and runs from 1:1 to 21:1.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
