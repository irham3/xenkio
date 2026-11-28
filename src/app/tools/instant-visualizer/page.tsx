import { Metadata } from 'next';
import InstantVisualizerClient from './client';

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
    openGraph: {
        title: 'Instant Visualizer | Paste Data → Get Dashboard',
        description: 'Turn any spreadsheet data into an interactive dashboard in seconds. Free, private, and runs entirely in your browser.',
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
        </div>
    );
}
