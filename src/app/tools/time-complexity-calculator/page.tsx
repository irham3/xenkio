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
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
                    <div className="grid gap-10 border-t border-gray-200 pt-12 md:grid-cols-2">
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">
                                What is Time Complexity?
                            </h2>
                            <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                                <p>
                                    <strong className="text-ink">Big O Notation</strong> describes
                                    how the running time or memory usage of an algorithm grows relative
                                    to the input size <em>n</em>. It focuses on the dominant term and
                                    ignores constants.
                                </p>
                                <p>
                                    <strong className="text-ink">Time complexity</strong> measures
                                    the number of operations performed. A single loop is O(n); two nested
                                    loops are O(n²); divide-and-conquer algorithms like binary search are
                                    O(log n).
                                </p>
                                <p>
                                    <strong className="text-ink">Space complexity</strong> measures
                                    the additional memory your algorithm uses. Iterative solutions often
                                    need O(1) extra space, while recursive ones use stack space in
                                    proportion to their depth.
                                </p>
                                <p>
                                    This tool reads JavaScript-style, Python, and simple pseudocode without
                                    running it. No program can determine complexity for all code, so treat the
                                    result as an estimate: loops or recursion it does not recognise are shown
                                    as Unknown.
                                </p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">
                                How to Use This Tool
                            </h2>
                            <div className="space-y-2 text-sm text-gray-600">
                                {[
                                    { step: '1', text: 'Choose a quick pattern preset or paste your own code.' },
                                    { step: '2', text: 'Click "Analyze Complexity" to run the heuristic analysis.' },
                                    { step: '3', text: 'Review the estimated time and space Big O notation.' },
                                    { step: '4', text: 'Read the explanation to understand the detected patterns.' },
                                    { step: '5', text: 'Expand the reference table to compare all common complexities.' },
                                ].map((s) => (
                                    <div key={s.step} className="flex items-start gap-3 py-2 border-b border-gray-100 last:border-0">
                                        <span className="flex-none w-6 h-6 rounded-full bg-washi-deep text-ink text-xs font-semibold flex items-center justify-center">
                                            {s.step}
                                        </span>
                                        <span>{s.text}</span>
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
