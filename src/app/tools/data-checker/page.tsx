import { Metadata } from 'next';
import DataCheckerClient from './client';

export const metadata: Metadata = {
    title: 'Data Checker | Manual Data Validation Tool Online',
    description: 'Validate your CSV data manually row-by-row. Mark rows as valid or invalid, add comments, export results. Free browser-based data quality checker.',
    keywords: ['data checker', 'data validation', 'CSV checker', 'data quality', 'manual data check', 'validate data', 'data review tool', 'spreadsheet checker'],
    openGraph: {
        title: 'Data Checker | Manual Data Validation Tool',
        description: 'Validate CSV data manually row-by-row. Mark valid/invalid, add comments, and export results.',
        type: 'website',
        images: [
            {
                url: '/og-image.jpg',
                width: 1200,
                height: 630,
                alt: 'Xenkio | Free Browser-Based Tools',
                type: 'image/jpeg',
            },
        ],
    },
};

export default function DataCheckerPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Data Checker",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Validate your data manually row-by-row. Mark valid/invalid, add comments, and export results as CSV.",
        "featureList": [
            "Manual row-by-row validation",
            "Mark rows as valid or invalid",
            "Add comments to rows",
            "CSV, TSV and Excel import",
            "CSV export",
            "Keyboard shortcuts for speed",
            "Progress tracking"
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
                <DataCheckerClient />
            </section>

            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
                    <div className="grid gap-10 border-t border-gray-200 pt-12 lg:grid-cols-2">
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Manual Data Validation</h2>
                            <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                                <p>
                                    <strong className="text-ink">Row-by-Row Review</strong> | Check each data entry
                                    individually, marking it as valid or invalid with a single click.
                                </p>
                                <p>
                                    <strong className="text-ink">Keyboard Shortcuts</strong> | Speed through your data
                                    using keyboard shortcuts: V for valid, X for invalid, arrows to navigate.
                                </p>
                                <p>
                                    <strong className="text-ink">Add Comments</strong> | Leave notes on problematic rows
                                    explaining what&apos;s wrong for your team or future reference.
                                </p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Import & Export</h2>
                            <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                                <p>
                                    <strong className="text-ink">Multiple Formats</strong> | Paste lines of text, or
                                    upload CSV, TSV and Excel files and review one record at a time with its column names.
                                </p>
                                <p>
                                    <strong className="text-ink">Export Results</strong> | Download your review as a CSV
                                    file with status, comment and review time columns appended to each row.
                                </p>
                                <p>
                                    <strong className="text-ink">Progress Tracking</strong> | See your review progress
                                    at a glance with visual indicators showing how many rows you&apos;ve checked.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="panel mt-12 p-6">
                        <h3 className="text-lg font-semibold text-ink mb-4">Common Use Cases</h3>
                        <ul className="grid md:grid-cols-2 gap-3 text-sm text-gray-600">
                            <li className="flex items-start gap-2">
                                <span className="text-primary-600 mt-1">•</span>
                                Verify imported customer data before processing
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-primary-600 mt-1">•</span>
                                Review survey responses for completeness
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-primary-600 mt-1">•</span>
                                Check product listings for missing information
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-primary-600 mt-1">•</span>
                                Validate employee records during audits
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-primary-600 mt-1">•</span>
                                Review transaction data for anomalies
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-primary-600 mt-1">•</span>
                                Quality check data migration results
                            </li>
                        </ul>
                    </div>
                </div>
            </section>
        </div>
    );
}
