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

      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Files and export</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>
                  <strong className="font-semibold text-ink">Import</strong> pasted lines or CSV, TSV and Excel files, reviewed one record at a time with column names.
                </li>
                <li>
                  <strong className="font-semibold text-ink">Export</strong> a CSV with status, comment and review time columns added to each row.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
        </div>
    );
}
