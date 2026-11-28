import { Metadata } from 'next';
import YamlValidatorClient from './client';

export const metadata: Metadata = {
    title: 'YAML Validator & Formatter | Free Online YAML Checker',
    description:
        'Validate, format, and convert YAML instantly. Detect syntax errors with line/column info, convert YAML to JSON or JSON to YAML. 100% client-side and free.',
    keywords: [
        'yaml validator',
        'yaml checker',
        'yaml formatter',
        'yaml linter',
        'yaml to json',
        'json to yaml',
        'validate yaml online',
        'yaml syntax checker',
        'yaml beautifier',
        'yaml parser',
    ],
    openGraph: {
        title: 'YAML Validator & Formatter | Free Online YAML Checker',
        description:
            'Validate, format, and convert YAML instantly. Detect syntax errors, convert YAML to JSON and back. Free, secure, 100% client-side.',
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
        title: 'YAML Validator & Formatter',
        description:
            'Validate, format, and convert YAML instantly. Detect errors with line/column info.',
        images: ['/og-image.jpg'],
    },
};

export default function YamlValidatorPage() {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'YAML Validator',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description:
            'Validate, format, and convert YAML data instantly. Detect syntax errors with precise line and column information.',
        featureList: [
            'Real-time YAML validation',
            'Format & beautify YAML',
            'Convert YAML to JSON',
            'Convert JSON to YAML',
            'Precise error location (line & column)',
            'Multi-document YAML support',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-8">
                <YamlValidatorClient />
            </section>

            {/* Educational Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
                    <div className="grid gap-10 border-t border-gray-200 pt-12 md:grid-cols-2">
                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">
                                What is a YAML Validator?
                            </h2>
                            <div className="space-y-4 text-gray-600 leading-relaxed font-medium">
                                <p>
                                    A{' '}
                                    <strong className="text-ink">YAML Validator</strong> checks
                                    your YAML (YAML Ain&apos;t Markup Language) files for syntax
                                    errors and structural issues before they reach production. Even a
                                    single indentation mistake can crash a CI/CD pipeline or
                                    misconfigure a Kubernetes deployment.
                                </p>
                                <p>
                                    This tool validates in real-time as you type, pinpoints the
                                    exact line and column of each error, formats your YAML with
                                    consistent indentation, and converts between YAML and JSON
                                    seamlessly.
                                </p>
                            </div>
                        </div>
                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">
                                Key Features
                            </h2>
                            <div className="grid sm:grid-cols-2 gap-4">
                                {[
                                    {
                                        title: 'Real-time Validation',
                                        desc: 'Instant syntax check as you type.',
                                    },
                                    {
                                        title: 'Error Location',
                                        desc: 'Precise line & column info for every error.',
                                    },
                                    {
                                        title: 'YAML → JSON',
                                        desc: 'Convert YAML to formatted JSON instantly.',
                                    },
                                    {
                                        title: 'JSON → YAML',
                                        desc: 'Convert JSON payloads to clean YAML.',
                                    },
                                    {
                                        title: 'Multi-document',
                                        desc: 'Supports multi-document YAML files (---).',
                                    },
                                    {
                                        title: '100% Private',
                                        desc: 'Everything runs in your browser. Nothing is sent to a server.',
                                    },
                                ].map((f, i) => (
                                    <div
                                        key={i}
                                        className="border-t border-gray-200 pt-3"
                                    >
                                        <h3 className="font-semibold text-ink mb-1">
                                            {f.title}
                                        </h3>
                                        <p className="text-xs text-gray-500 font-medium">
                                            {f.desc}
                                        </p>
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
