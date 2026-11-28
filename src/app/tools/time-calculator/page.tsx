import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ToolGuide } from '@/components/tools/tool-guide';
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
        <>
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
            <ToolGuide
                title="What does the Time Calculator do?"
                summary="Time Calculator takes times in hours, minutes and seconds and returns the duration between two of them, or adds or subtracts an amount and shows any day change."
                questions={[
                    {
                        question: "How does it handle crossing midnight?",
                        answer: "An end earlier than the start shows a negative result plus an overnight duration assuming next day: 22:00 to 06:00 gives 08:00:00.",
                    },
                    {
                        question: "Does it account for dates or time zones?",
                        answer: "No. It is plain clock arithmetic, ignoring dates, time zones and daylight saving. Added or subtracted amounts range from 0 to 1,000,000,000.",
                    },
                ]}
            />
        </>
    );
}
