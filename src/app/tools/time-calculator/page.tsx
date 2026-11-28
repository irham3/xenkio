import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { TimeCalculatorClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'time-calculator';

export const metadata: Metadata = {
    title: 'Time Calculator: Add and Subtract Time',
    description:
        'Calculate the exact difference between two times in hours, minutes, and seconds. Add or subtract any duration from a given time.',
    keywords: [
        'time calculator',
        'time difference calculator',
        'hours minutes seconds calculator',
        'add time calculator',
        'subtract time calculator',
        'time duration calculator',
        'time arithmetic calculator',
        'HH MM SS calculator',
    ],
    openGraph: {
        title: 'Time Calculator',
        description:
            'Calculate time differences, add or subtract hours, minutes, or seconds from any time. Free, fast, and private.',
        type: 'website',
        images: [{ url: '/og-image.jpg', width: 1200, height: 630, type: 'image/jpeg' }],
    },
};

export default function TimeCalculatorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Time Calculator',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Time difference in hours, minutes, and seconds',
            'Add or subtract hours, minutes, seconds',
            'Total seconds, minutes, hours between times',
            'Next-day and previous-day tracking',
            'Overnight difference when the end is before the start',
            'Instant results, no server needed',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <TimeCalculatorClient />
            </section>
        </div>
    );
}
