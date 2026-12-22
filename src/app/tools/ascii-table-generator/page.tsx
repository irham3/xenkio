import { Metadata } from 'next';
import { AsciiTableGeneratorTool } from '@/features/ascii-table-generator/components/ascii-table-generator-tool';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'ASCII Table Generator: CSV to Text Tables',
    description:
        'Generate clean ASCII tables from CSV, TSV, semicolon-separated, or pipe-separated data. Copy plain text tables for READMEs, terminals, docs, and tickets.',
    keywords: [
        'ascii table generator',
        'csv to ascii table',
        'plain text table',
        'terminal table',
        'readme table generator',
        'text table generator',
    ],
};

export default function AsciiTableGeneratorPage() {
    return (
        <ToolPage
            slug="ascii-table-generator"
            name="ASCII Table Generator"
            category="UtilitiesApplication"
            description="Generate clean ASCII tables from CSV, TSV, semicolon-separated, or pipe-separated data."
            features={[
                'CSV, TSV, semicolon, and pipe input',
                'Automatic delimiter detection',
                'Header row support',
                'ASCII, Unicode box, and Markdown table styles',
                'Column alignment options',
                'Long cell wrapping',
                'Copy and TXT download',
                'Client-side processing',
            ]}
            tool={<AsciiTableGeneratorTool />}
        >
            <GuideSection title="Output">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">ASCII borders</strong> use plus, dash and pipe
                        characters that suit terminals, source comments and README files.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">Long cells</strong> wrap onto more lines when they
                        exceed the maximum column width.
                    </li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
