import { Metadata } from 'next';
import UnicodeAnalyzerClient from './client';

export const metadata: Metadata = {
    title: 'Unicode Analyzer: Code Points and UTF-8',
    description: 'Inspect text character by character: code points, UTF-8 bytes, categories, blocks and normalisation forms, all in your browser.',
    keywords: ['unicode analyzer', 'unicode inspector', 'code point viewer', 'utf-8 bytes', 'unicode categories', 'text normalization', 'unicode blocks', 'character analysis'],
    openGraph: {
        title: 'Unicode Analyzer | Inspect Code Points, UTF-8, Categories Online',
        description: 'Analyze any text character by character. View Unicode code points, UTF-8 bytes, categories, and normalization forms.',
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

export default function UnicodeAnalyzerPage() {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Unicode Analyzer',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description:
            'Analyze any text character by character. View Unicode code points, UTF-8 bytes, character categories, blocks, and normalization forms.',
        featureList: [
            'Unicode code point inspection',
            'UTF-8 and UTF-16 byte breakdown',
            'Character category detection',
            'Unicode block identification',
            'Text normalization (NFC/NFD/NFKC/NFKD)',
            'Invisible and special character detection',
            'Code point list export',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <UnicodeAnalyzerClient />
            </section>

            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Character-Level Inspection</h2>
                            <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                                <p>
                                    <strong className="font-semibold text-ink">Code Points</strong> | Every character
                                    in Unicode is assigned a unique number (code point) expressed as U+XXXX.
                                    This tool reveals the code point for each character in your text.
                                </p>
                                <p>
                                    <strong className="font-semibold text-ink">UTF-8 Encoding</strong> | See the exact
                                    byte sequence used to encode each character in UTF-8 — the most common
                                    encoding on the web. ASCII characters use 1 byte; emoji and CJK use 3–4.
                                </p>
                                <p>
                                    <strong className="font-semibold text-ink">Invisible Characters</strong> | Detect
                                    zero-width spaces, non-breaking spaces, directional overrides, and other
                                    invisible characters that can cause unexpected bugs or security issues.
                                </p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Unicode Normalization</h2>
                            <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                                <p>
                                    <strong className="font-semibold text-ink">NFC (Canonical Composition)</strong> | The
                                    recommended form for web and storage. Combines base characters and combining
                                    marks into precomposed forms (e.g., é as one code point).
                                </p>
                                <p>
                                    <strong className="font-semibold text-ink">NFD (Canonical Decomposition)</strong> | Splits
                                    precomposed characters into base + combining marks. Useful for processing
                                    individual components of accented letters.
                                </p>
                                <p>
                                    <strong className="font-semibold text-ink">NFKC / NFKD</strong> | Compatibility
                                    normalization replaces stylistic variants (ﬁ → fi, ① → 1) and fullwidth
                                    forms. Essential for text comparison and search normalization.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
