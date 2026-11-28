import { Metadata } from 'next';
import DataVerifierClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'Data Verifier: Compare Excel and CSV Data',
    description: 'Verify and synchronize mismatched data between two sources instantly. Paste Excel or CSV data, find differences, and fix errors row-by-row.',
    keywords: ['data verifier', 'excel compare', 'csv compare', 'data matching', 'data synchronization', 'find differences in excel', 'data consolidation tool'],
};

export default function DataVerifierPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Data Verifier",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Verify and synchronize mismatched data between two sources instantly. Paste Excel or CSV data, find differences, and fix errors row-by-row.",
        "featureList": [
            "Side-by-side data comparison",
            "Real-time highlighting of mismatched cells",
            "Missing row detection in both directions",
            "CSV, TSV and Excel file upload",
            "One-click data synchronization",
            "100% Client-side processing (Privacy focused)"
        ]
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-8">
                <DataVerifierClient />
            </section>
            <ToolGuide
                title="What is the Data Verifier used for?"
                summary="Data Verifier compares a target table with one or more reference tables, pasted or imported from CSV or Excel files. It matches rows on key columns, marks differing values, missing records and duplicates, lets you copy reference values into the target, and exports the corrected data or a verification report as CSV."
                steps={[
                    'Paste or upload the target data and each reference source, headers included.',
                    'Press Next: Map & Match, then check the key columns and column mappings.',
                    'Press Initialize Verifier to compare the records.',
                    'Press Repair or Quick fix filtered, then Download CSV or Issue report.',
                ]}
                questions={[
                    {
                        question: 'Which files can I import?',
                        answer: 'You can load CSV, TSV, TXT, XLSX, XLSM, XLSB, XLS and ODS files up to 20 MB, and pick a sheet when a workbook has several. Pasted cells from a spreadsheet work as well.',
                    },
                    {
                        question: 'How do the match types differ?',
                        answer: 'Exact Match requires equal values. Contains accepts one value inside the other after ignoring punctuation and spaces. Fuzzy accepts text that is at least 75 percent similar by edit distance. Loose matches are marked as partial so you can review them.',
                    },
                    {
                        question: 'Where is my data stored?',
                        answer: 'The comparison runs on your device. Pasted data and the current project are saved in this browser so they survive a reload. Press Clear all data to remove them, especially on a shared computer.',
                    },
                ]}
            />
        </div>
    );
}
