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
                summary="Data Verifier compares a target table with reference tables, pasted or imported from CSV or Excel, marks differences, missing records and duplicates, and exports corrected data or a CSV report."
                questions={[
                    {
                        question: 'Which files can I import?',
                        answer: 'CSV, TSV, TXT, XLSX, XLSM, XLSB, XLS and ODS files up to 20 MB. You can pick a sheet when a workbook has several.',
                    },
                    {
                        question: 'Where is my data stored?',
                        answer: 'Comparison runs on your device. Pasted data and the current project are saved in this browser; press Clear all data to remove them, especially on shared computers.',
                    },
                ]}
            />
        </div>
    );
}
