import { Metadata } from 'next';
import DataCheckerClient from './client';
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
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Files and export</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    <strong className="font-semibold text-ink">Import</strong> pasted lines or CSV, TSV
                                    and Excel files, reviewed one record at a time with column names.
                                </li>
                                <li>
                                    <strong className="font-semibold text-ink">Export</strong> a CSV with status,
                                    comment and review time columns added to each row.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
