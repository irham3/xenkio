import { Metadata } from 'next';
import DataCheckerClient from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Data Checker | Manual Data Validation Tool Online',
    description:
        'Validate your CSV data manually row-by-row. Mark rows as valid or invalid, add comments, export results. Free browser-based data quality checker.',
    keywords: [
        'data checker',
        'data validation',
        'CSV checker',
        'data quality',
        'manual data check',
        'validate data',
        'data review tool',
        'spreadsheet checker',
    ],
};

export default function DataCheckerPage() {
    return (
        <ToolPage
            slug="data-checker"
            name="Data Checker"
            category="UtilitiesApplication"
            description="Validate your data manually row-by-row. Mark valid/invalid, add comments, and export results as CSV."
            features={[
                'Manual row-by-row validation',
                'Mark rows as valid or invalid',
                'Add comments to rows',
                'CSV, TSV and Excel import',
                'CSV export',
                'Keyboard shortcuts for speed',
                'Progress tracking',
            ]}
            tool={<DataCheckerClient />}
        >
            <GuideSection title="Files and export">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">Import</strong> pasted lines or CSV, TSV and Excel
                        files, reviewed one record at a time with column names.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">Export</strong> a CSV with status, comment and review
                        time columns added to each row.
                    </li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
