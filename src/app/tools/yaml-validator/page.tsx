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

            {/* SEO Content */}
            <section>
              <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                <div className="grid gap-10 lg:grid-cols-2">
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Formatting changes</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>Formatting does not keep comments, and merge keys are expanded.</li>
                      <li>Anchors and aliases stay in formatted YAML, and dates stay as written.</li>
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Converting to JSON</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>A file with several documents becomes a JSON array.</li>
                      <li>Values JSON cannot hold, such as infinity, NaN or circular aliases, are reported as errors.</li>
                      <li>Integers beyond 9007199254740991 lose precision unless quoted.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>
        </div>
    );
}
