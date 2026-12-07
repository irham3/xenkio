import { Metadata } from 'next';
import { DataVerifierContent } from '@/features/data-verifier/components/data-verifier-content';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Data Verifier: Compare Excel and CSV Data',
    description:
        'Verify and synchronize mismatched data between two sources instantly. Paste Excel or CSV data, find differences, and fix errors row-by-row.',
    keywords: [
        'data verifier',
        'excel compare',
        'csv compare',
        'data matching',
        'data synchronization',
        'find differences in excel',
        'data consolidation tool',
    ],
};

export default function DataVerifierPage() {
    return (
        <ToolPage
            slug="data-verifier"
            name="Data Verifier"
            category="UtilitiesApplication"
            description="Verify and synchronize mismatched data between two sources instantly. Paste Excel or CSV data, find differences, and fix errors row-by-row."
            features={[
                'Side-by-side data comparison',
                'Real-time highlighting of mismatched cells',
                'Missing row detection in both directions',
                'CSV, TSV and Excel file upload',
                'One-click data synchronization',
                '100% Client-side processing (Privacy focused)',
            ]}
            tool={<DataVerifierContent />}
        >
            <ToolGuide
                title="What is the Data Verifier used for?"
                summary="Data Verifier compares a target table with reference tables, pasted or imported from CSV or Excel, marks differences, missing records and duplicates, and exports corrected data or a CSV report."
                questions={[
                    {
                        question: 'Which files can I import?',
                        answer: 'CSV, TSV, TXT, XLSX, XLSM, XLSB, XLS and ODS files of any size your browser can open. You can pick a sheet when a workbook has several.',
                    },
                    {
                        question: 'Where is my data stored?',
                        answer: 'Comparison runs on your device. Pasted data and the current project are saved in this browser; press Clear all data to remove them, especially on shared computers.',
                    },
                ]}
            />
        </ToolPage>
    );
}
