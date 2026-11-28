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
                title="What does Instant Visualizer do with a table?"
                summary="Instant Visualizer reads a table pasted from Excel or Google Sheets, or a CSV, TSV or spreadsheet file, detects which columns are dates, numbers or categories, and builds summary cards, suggested charts and a sortable data preview. The analysis runs in your browser, with a header row required."
                steps={[
                    'Paste your table, or drop a CSV or Excel file.',
                    'Set Number format if decimals use a comma or are read incorrectly.',
                    'Press Analyze & Visualize Data.',
                    'Use Add Chart for your own grouping, aggregation and filters, then export a chart as PNG or CSV.',
                ]}
                questions={[
                    {
                        question: 'How are column types detected?',
                        answer: 'A column counts as a date or a number when at least 80 percent of its filled cells parse that way. ID-like names, leading zeros and very long digit strings are treated as labels. You can change a type or hide a column in the Data Preview.',
                    },
                    {
                        question: 'Which charts and calculations are available?',
                        answer: 'Line, bar, area, pie and scatter charts, with sum, average, count, minimum and maximum aggregations. Dates can be grouped by day, week, month or year. Category charts show the top 30 groups, and scatter plots sample down to about 1,000 points.',
                    },
                    {
                        question: 'Is there a file size limit?',
                        answer: "Uploaded files can be up to 20 MB, and a spreadsheet sheet up to about two million cells. Your table and charts are kept in this browser's local storage when it fits, so clear the data on a shared computer.",
                    },
                ]}
            />
        </div>
    );
}
