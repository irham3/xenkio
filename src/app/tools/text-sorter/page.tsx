import { Metadata } from 'next';
import { TextSorterTool } from '@/features/text-sorter/components/text-sorter-tool';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Sort Lines and Remove Duplicate Lines Online',
    description:
        'Sort lines A to Z, by number or length, or remove duplicate lines and keep the original order. Custom separators, runs in your browser.',
    keywords: [
        'text sorter',
        'sort lines',
        'alphabetical sorter',
        'sort list online',
        'natural sort',
        'numeric sort',
        'sort by length',
        'reverse list',
        'shuffle list',
        'remove duplicates',
        'duplicate line remover',
        'remove duplicate lines',
        'unique lines',
        'deduplicate text',
        'list sorter',
    ],
};

export default function TextSorterPage() {
    return (
        <ToolPage
            slug="text-sorter"
            name="Text Sorter & Duplicate Remover"
            category="UtilitiesApplication"
            description="Sort any text or list, or remove duplicate lines while keeping the original order."
            features={[
                'Alphabetical A → Z and Z → A sorting',
                'Natural order sorting (item2 before item10)',
                'Numeric ascending and descending',
                'Sort by line length',
                'Reverse current order',
                'Random shuffle (Fisher–Yates)',
                'Remove duplicates, keeping the original order if you like',
                'Trim and remove empty items',
                'Custom separators: newline, comma, semicolon, space, tab, pipe',
            ]}
            tool={<TextSorterTool />}
        >
            {/* SEO Content */}
            <GuideSection title="Sorting rules">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">Natural order</strong> compares embedded numbers by
                        value, so item2 comes before item10.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">Numeric</strong> sorts by the first number in each
                        entry, reading commas as thousands separators.
                    </li>
                    <li>Entries without a number go last in both directions.</li>
                    <li>
                        <strong className="font-semibold text-ink">Length</strong> counts visible characters, so one
                        emoji counts once, and ties are sorted alphabetically.
                    </li>
                </ul>
            </GuideSection>
            <GuideSection title="Separators and cleanup">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Output uses the separator you picked.</li>
                    <li>
                        <strong className="font-semibold text-ink">Remove duplicates</strong> runs before sorting and
                        ignores letter case unless Case sensitive is on. With Keep order, the first occurrence of each
                        entry stays where it was.
                    </li>
                    <li>A single newline at the end of the input does not count as an extra entry.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
