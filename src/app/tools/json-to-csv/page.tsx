
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { JsonToCsvClient } from './client';
import { JsonToCsvContent } from '@/features/json-to-csv';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const SLUG = 'json-to-csv';

export const metadata: Metadata = {
    title: 'JSON to CSV Converter - Free Online Tool',
    description: 'Convert JSON to CSV format instantly with table preview. Flatten nested objects, pick a delimiter, and process data in your browser.',
    keywords: ['json to csv', 'json converter', 'csv converter', 'json formatter', 'developer tools', 'json table preview'],
};

export default function JsonToCsvPage() {
    const tool = TOOLS.find(t => t.slug === SLUG);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "JSON to CSV Converter",
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Flatten nested JSON objects",
            "Table Preview Mode",
            "Comma, semicolon, tab or pipe delimiter",
            "Drag & Drop File Upload",
            "Client-side processing (secure)",
            "Download CSV",
            "Copy to Clipboard"
        ]
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />


                {/* Feature UI - Interactive Tool */}
                <JsonToCsvClient />

                {/* Content Section - Explanation & Features */}
                <div className="mt-8">
                    <JsonToCsvContent />
                </div>
            </div>
            <ToolGuide
                title="How is JSON turned into CSV rows?"
                summary="JSON to CSV Converter takes pasted JSON or a .json file and turns each array item into a row, with columns collected from every key. A single object becomes one row. You can copy the text, preview it as a table or download converted_data.csv, all processed in your browser."
                steps={[
                    'Paste JSON, drop a .json file, or press Load Sample.',
                    'Choose a delimiter and set Flatten Object, Escape Formulas and Excel BOM.',
                    'Review the CSV Text or Table Preview tab.',
                    'Press Copy or Download.',
                ]}
                questions={[
                    {
                        question: 'What happens to arrays, nulls and large numbers?',
                        answer: 'Arrays are written into one cell as JSON text, and null becomes an empty cell. Numbers keep the exact digits from your input, so long IDs are not rounded by the converter. Keys missing from some records leave those cells blank.',
                    },
                    {
                        question: 'What does Escape Formulas protect against?',
                        answer: 'Spreadsheet programs may run a cell that starts with an equals sign, plus, minus or at sign as a formula. With the option on, which is the default, such text gets a leading apostrophe. Plain negative and positive numbers are left unchanged.',
                    },
                    {
                        question: 'Why does Excel show strange characters?',
                        answer: 'Excel may guess the wrong text encoding. Keep Excel BOM switched on so the downloaded file starts with a UTF-8 byte order mark. If everything lands in one column, try the semicolon delimiter, which some regional settings expect.',
                    },
                ]}
            />
        </>
    );
}
