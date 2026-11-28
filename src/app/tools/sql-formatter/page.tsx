import { Metadata } from 'next';
import SqlFormatterClient from './client';

export const metadata: Metadata = {
    title: 'SQL Formatter & Beautifier',
    description: 'Format, beautify, and clean up SQL queries instantly. Supports MySQL, PostgreSQL, SQLite, SQL Server, Oracle PL/SQL, and more. 100% client-side.',
    keywords: ['sql formatter', 'sql beautifier', 'format sql online', 'sql prettifier', 'mysql formatter', 'postgresql formatter', 'sql indent', 'sql query formatter'],
    openGraph: {
        title: 'SQL Formatter & Beautifier | Free Online Tool',
        description: 'Format and beautify SQL queries instantly with support for multiple dialects. 100% secure client-side processing.',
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
    twitter: {
        card: 'summary_large_image',
        title: 'SQL Formatter & Beautifier',
        description: 'Format and beautify SQL queries instantly with support for multiple SQL dialects.',
        images: ['/og-image.jpg'],
    },
};

export default function SqlFormatterPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "SQL Formatter",
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Format, beautify, and clean up SQL queries instantly. Supports multiple SQL dialects.",
        "featureList": [
            "Format SQL queries",
            "Support for MySQL, PostgreSQL, SQLite, SQL Server, Oracle PL/SQL",
            "Customizable indentation and keyword case",
            "One-click copy and download",
            "100% client-side processing"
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
                <SqlFormatterClient />
            </section>

            {/* Educational Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
                    <div className="space-y-3 border-t border-gray-200 pt-12 text-sm leading-relaxed text-gray-600 [&>*]:max-w-2xl">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">What formatting does not do</h2>
                        <p>Formatting changes indentation, line breaks and letter case, not what the query does.</p>
                        <p>It does not check the query against your database, so a formatted query can still fail to run.</p>
                        <p>Pick the dialect that matches your database, because other dialects may reject its syntax.</p>
                    </div>
                </div>
            </section>
        </div>
    );
}
