import { Metadata } from 'next';
import { CaseConverterTool } from '@/features/case-converter/components/case-converter-tool';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Case Converter | Transform Text to Any Case Online',
    description:
        'Convert text between uppercase, lowercase, title case, camelCase, snake_case, kebab-case and more. Free online text case converter tool.',
    keywords: [
        'case converter',
        'text converter',
        'uppercase',
        'lowercase',
        'title case',
        'camelCase',
        'snake_case',
        'kebab-case',
    ],
};

export default function CaseConverterPage() {
    return (
        <ToolPage
            slug="case-converter"
            name="Case Converter"
            category="UtilitiesApplication"
            description="Convert text between uppercase, lowercase, title case, camelCase, and more."
            features={['UPPERCASE', 'lowercase', 'Title Case', 'camelCase', 'snake_case', 'kebab-case']}
            tool={<CaseConverterTool />}
        >
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">How cases convert</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    <strong className="font-semibold text-ink">Sentence case</strong> capitalizes the
                                    first letter of each sentence and lowercases the rest, including names.
                                </li>
                                <li>
                                    <strong className="font-semibold text-ink">Developer cases</strong> such as
                                    camelCase and snake_case convert each line separately.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
