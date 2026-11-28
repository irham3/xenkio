import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { TimeComplexityCalculatorClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'time-complexity-calculator';

export const metadata: Metadata = {
    title: 'Time Complexity Calculator',
    description:
        'Estimate the time and space complexity of your algorithm from its loops, recursion, and divide-and-conquer patterns, with an explanation of each finding.',
    keywords: [
        'time complexity calculator',
        'big o notation',
        'algorithm complexity',
        'space complexity',
        'big o calculator',
        'algorithm analysis',
        'O(n) O(n²) O(log n)',
        'kalkulator kompleksitas waktu',
        'analisis algoritma',
        'big o notation calculator',
    ],
    openGraph: {
        title: 'Time Complexity Calculator | Xenkio Tools',
        description:
            'Analyze Big O time and space complexity of your algorithm. Instant, no sign-up required.',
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

export default function TimeComplexityCalculatorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Time Complexity Calculator',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Estimate Big O time complexity from code',
            'Estimate Big O space complexity',
            'Recognize loop nesting depth',
            'Identify recursion patterns',
            'Identify divide-and-conquer patterns',
            'Identify factorial/permutation patterns',
            'Big O complexity reference table',
            'Growth rate visual comparison chart',
            'Common algorithm pattern presets',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            {/* Tool Section */}
            <section className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8">
                <TimeComplexityCalculatorClient />
            </section>

            {/* SEO Content */}
            <section>
              <div className="mx-auto w-full max-w-3xl px-4 pb-12 pt-4 sm:px-8">
                <div className="grid gap-10 lg:grid-cols-2">
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">What the estimate covers</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li><strong className="font-semibold text-ink">Big O</strong> describes how time or memory grows with input size n, ignoring constants.</li>
                      <li>The analyzer reads JavaScript-style code, Python and simple pseudocode.</li>
                      <li>Paste a single algorithm of up to 20,000 characters.</li>
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Limits</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>No program can determine complexity for all code, so treat every result as an estimate.</li>
                      <li>Loops or recursion that are not recognised show as Unknown.</li>
                      <li>Recursive code uses stack space in proportion to its depth.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>
        </div>
    );
}
