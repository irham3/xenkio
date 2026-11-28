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
                    <div className="grid gap-10 border-t border-gray-200 pt-12 md:grid-cols-2">
                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">What is a JSON Formatter?</h2>
                            <div className="space-y-4 text-gray-600 leading-relaxed font-medium">
                                <p>
                                    A <strong className="text-ink">JSON Formatter</strong> is an essential developer tool that transforms compact, raw JSON (JavaScript Object Notation) data into a readable, structured format with proper indentation and nesting.
                                </p>
                                <p>
                                    JSON is widely used in API integrations and modern web applications. This tool helps you instantly identify syntax errors, validate structure, and debug data relationships efficiently.
                                </p>
                            </div>
                        </div>
                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Key Features</h2>
                            <div className="grid sm:grid-cols-2 gap-4">
                                {[
                                    { title: 'Live Validation', desc: 'Syntax errors are reported with line and column as you type.' },
                                    { title: 'Custom Spacing', desc: 'Adjust indentation (2, 4, or 8 spaces).' },
                                    { title: 'Auto-Sort Keys', desc: 'Alphabetically sort JSON keys.' },
                                    { title: 'Exact Numbers', desc: 'Big integers and long decimals are kept digit for digit.' },
                                    { title: 'One-Click Copy', desc: 'Instantly copy result to clipboard.' }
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
