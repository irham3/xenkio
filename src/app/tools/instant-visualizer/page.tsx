import { Metadata } from 'next';
import InstantVisualizerClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'Instant Visualizer',
    description: 'Paste tabular data from Excel or CSV and instantly get interactive charts, KPI cards, and data insights — no setup needed.',
    keywords: [
        'instant visualizer',
        'data dashboard',
        'quick data analysis',
        'paste data chart',
        'CSV visualizer',
        'excel to chart',
        'data visualization tool',
        'online data analysis',
    ],
};

export default function InstantVisualizerPage(): React.ReactElement {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Instant Visualizer",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Paste tabular data and instantly get interactive charts, KPI cards, and data insights.",
        "featureList": [
            "Auto-detect columns (date, numeric, categorical)",
            "Smart chart recommendation (line, bar, area, pie, scatter)",
            "CSV, TSV and Excel file upload",
            "Interactive KPI cards with summary statistics",
            "Sortable data table preview",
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
                <InstantVisualizerClient />
            </section>
            <ToolGuide
                title="What does Instant Visualizer do?"
                summary="Instant Visualizer reads a pasted table or a CSV, TSV or spreadsheet file with a header row, detects column types, and builds summary cards, charts and a sortable preview in your browser."
                questions={[
                    {
                        question: 'Is there a file size limit?',
                        answer: "Files can be up to 20 MB, and a spreadsheet sheet up to about two million cells. Tables and charts stay in this browser's local storage when they fit, so clear data on shared computers.",
                    },
                    {
                        question: 'How are column types detected?',
                        answer: 'Dates and numbers need at least 80 percent of filled cells to parse. ID-like names, leading zeros and very long digit strings are treated as labels.',
                    },
                ]}
            />
        </div>
    );
}
