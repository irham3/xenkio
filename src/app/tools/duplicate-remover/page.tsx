import { Metadata } from 'next';
import { DuplicateRemoverTool } from '@/features/duplicate-remover/components/duplicate-remover-tool';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Duplicate Line Remover',
    description:
        'Remove duplicate lines from text instantly. Options for case sensitivity, trimming, empty line removal, and sorting. Free online duplicate line remover.',
    keywords: ['duplicate line remover', 'remove duplicates', 'unique lines', 'text cleaner', 'deduplicate text'],
};

export default function DuplicateRemoverPage() {
    return (
        <ToolPage
            slug="duplicate-remover"
            name="Duplicate Line Remover"
            category="UtilitiesApplication"
            description="Remove duplicate lines from text instantly with customizable options."
            features={[
                'Remove duplicate lines',
                'Case sensitive matching',
                'Trim whitespace',
                'Remove empty lines',
                'Sort output',
            ]}
            tool={<DuplicateRemoverTool />}
        >
            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="max-w-2xl space-y-3 text-sm text-gray-600 leading-relaxed">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">How lines are matched</h2>
                        <ul className="list-disc space-y-2 pl-5">
                            <li>The first occurrence keeps its place unless Sort output is on.</li>
                            <li>
                                Trim whitespace removes leading and trailing spaces, so lines differing only there
                                match.
                            </li>
                            <li>With Case sensitive off, lines differing only in letter case match.</li>
                            <li>Sort output orders numbers by value, so 2 comes before 10.</li>
                        </ul>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
