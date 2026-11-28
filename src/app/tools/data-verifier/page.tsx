import { Metadata } from 'next';
import DataVerifierClient from './client';

export const metadata: Metadata = {
    title: 'Data Verifier | Compare & Sync Excel/CSV Data Online',
    description: 'Verify and synchronize mismatched data between two sources instantly. Paste Excel or CSV data, find differences, and fix errors row-by-row.',
    keywords: ['data verifier', 'excel compare', 'csv compare', 'data matching', 'data synchronization', 'find differences in excel', 'data consolidation tool'],
    openGraph: {
        title: 'Data Verifier | Fast Data Comparison Tool',
        description: 'Find mismatches and synchronize data from two different sources safely in your browser.',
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
        </div>
    );
}
