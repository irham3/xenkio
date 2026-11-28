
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
                summary="JSON to CSV Converter turns each array item from pasted JSON or a .json file into a row, with columns from every key. A single object becomes one row. It runs in your browser."
                questions={[
                    {
                        question: 'What happens to arrays, nulls and large numbers?',
                        answer: 'Arrays become JSON text in one cell, null becomes an empty cell, and numbers keep their exact input digits, so the converter does not round long IDs.',
                    },
                    {
                        question: 'What does Escape Formulas protect against?',
                        answer: 'On by default, it adds an apostrophe before text starting with =, +, - or @ so spreadsheets do not run it. Plain numbers are unchanged.',
                    },
                ]}
            />
        </>
    );
}
