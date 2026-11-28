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
                    <div className="grid gap-10 border-t border-gray-200 pt-12 md:grid-cols-2">
                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">What is a SQL Formatter?</h2>
                            <div className="space-y-4 text-gray-600 leading-relaxed font-medium">
                                <p>
                                    A <strong className="text-ink">SQL Formatter</strong> is a developer tool that transforms compact or messy SQL queries into well-structured, readable code with consistent indentation and formatting.
                                </p>
                                <p>
                                    SQL is the standard language for managing relational databases. This tool helps you improve query readability, identify logic errors, and maintain coding standards across your team.
                                </p>
                            </div>
                        </div>
                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Key Features</h2>
                            <div className="grid sm:grid-cols-2 gap-4">
                                {[
                                    { title: 'Multiple Dialects', desc: 'MySQL, PostgreSQL, SQLite, SQL Server, and more.' },
                                    { title: 'Keyword Case', desc: 'UPPERCASE, lowercase, or preserve original case.' },
                                    { title: 'Custom Indentation', desc: 'Choose 2 spaces, 4 spaces or tabs.' },
                                    { title: 'One-Click Copy', desc: 'Instantly copy formatted result to clipboard.' }
                                ].map((f, i) => (
                                    <div key={i} className="border-t border-gray-200 pt-3">
                                        <h3 className="font-semibold text-ink mb-1">{f.title}</h3>
                                        <p className="text-xs text-gray-500 font-medium">{f.desc}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
