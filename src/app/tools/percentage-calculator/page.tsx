import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TOOLS } from '@/data/tools';
import { PercentageCalculatorClient } from './client';

const slug = 'percentage-calculator';

export const metadata: Metadata = {
    title: 'Percentage Calculator: Percent Of and Change',
    description:
        'Calculate percentages instantly: find percent of a number, percentage share, percent change, and percentage increase or decrease.',
    keywords: [
        'percentage calculator',
        'percent calculator',
        'calculate percentage',
        'percentage increase calculator',
        'percentage decrease calculator',
        'percent change calculator',
        'what percent calculator',
        'online percentage calculator',
    ],
    openGraph: {
        title: 'Percentage Calculator',
        description:
            'Calculate percent of a value, percentage share, percent change, and add or subtract percentages instantly.',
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

export default function PercentageCalculatorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Percentage Calculator',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Find what a percentage of a number equals',
            'Find what percent one number is of another',
            'Calculate percentage increase or decrease',
            'Add or subtract a percentage from a value',
            'Find the whole value from a part and its percentage',
            'Copy results instantly',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <PercentageCalculatorClient />
            </section>

            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-12 sm:px-8">
                    <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-gray-600">
                        <h2 className="text-xl font-semibold text-ink">How percentage math works</h2>
                        <p>To find 20% of 150, multiply 150 by 0.20, which gives 30.</p>
                        <p>Percent change subtracts the old value from the new one, divides by the absolute old value, then multiplies by 100.</p>
                        <p>A starting value of zero has no percent change.</p>
                    </div>
                </div>
            </section>
        </div>
    );
}
