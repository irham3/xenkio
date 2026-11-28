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
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Encoding and normalization</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>UTF-8 uses one byte for ASCII and two to four bytes for everything else.</li>
                      <li><strong className="font-semibold text-ink">NFC</strong> composes characters and is the usual form for web text and storage.</li>
                      <li><strong className="font-semibold text-ink">NFD</strong> splits them into base characters and combining marks.</li>
                      <li><strong className="font-semibold text-ink">NFKC and NFKD</strong> also replace compatibility variants, such as ﬁ with fi and ① with 1.</li>
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Hidden characters</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>Zero-width spaces, non-breaking spaces and direction overrides can cause bugs or disguise text.</li>
                      <li>Normalizing with a compatibility form can change meaning, so check the result before saving it.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>
        </div>
    );
}
