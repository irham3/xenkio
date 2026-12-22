import { Metadata } from 'next';
import { CaseConverterTool } from '@/features/case-converter/components/case-converter-tool';
import { GuideSection } from '@/components/tools/tool-guide';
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
            <GuideSection title="How cases convert">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">Sentence case</strong> capitalizes the first letter
                        of each sentence and lowercases the rest, including names.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">Developer cases</strong> such as camelCase and
                        snake_case convert each line separately.
                    </li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
