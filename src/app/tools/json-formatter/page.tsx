import { Metadata } from 'next';
import JsonFormatterClient from './client';

export const metadata: Metadata = {
    title: 'JSON Formatter & Validator',
    description: 'Format, beautify, and validate JSON data instantly. Free online tool with syntax validation, custom indentation, and key sorting. 100% client-side.',
    keywords: ['json formatter', 'json beautifier', 'json validator', 'format json online', 'beautify json', 'json minifier', 'json prettifier', 'validate json'],
    openGraph: {
        title: 'JSON Formatter & Validator | Free Online Tool',
        description: 'Format, beautify, and validate JSON data instantly with customizable options. 100% secure client-side processing.',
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
        title: 'JSON Formatter & Validator',
        description: 'Format and beautify JSON data instantly with customizable indentation options.',
      images: ['/og-image.jpg'],

    },
};

export default function JsonFormatterPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "JSON Formatter",
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Format, beautify, and validate JSON data instantly. Free online tool with customizable indentation.",
        "featureList": [
            "Beautify JSON",
            "Minify JSON",
            "Validate JSON",
            "Sort JSON keys",
            "Custom indentation"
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
                <JsonFormatterClient />
            </section>

            {/* Educational Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
                    <div className="space-y-4 border-t border-gray-200 pt-12">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Parsing rules and limits</h2>
                        <ul className="max-w-2xl list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
                            <li>Syntax errors are reported with line and column as you type.</li>
                            <li>Big integers and long decimals are kept digit for digit.</li>
                            <li>Sorting compares character codes, so uppercase keys come before lowercase ones.</li>
                            <li>Syntax highlighting is turned off above 50,000 characters.</li>
                        </ul>
                    </div>
                </div>
            </section>
        </div>
    );
}
