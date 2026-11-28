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
                summary="Time Calculator works with hours, minutes and seconds in two ways. It finds the duration between a start and an end time, with totals in hours, minutes and seconds, or it adds or subtracts an amount from a base time and reports whether the answer lands on another day."
                steps={[
                    "Choose Time Difference or Add / Subtract.",
                    "Enter times as HH:MM or HH:MM:SS, or press Use now.",
                    "For arithmetic, pick Add or Subtract, type an amount and select the unit.",
                    "Read the result and the day or overnight note.",
                ]}
                questions={[
                    {
                        question: "How does it handle a shift that crosses midnight?",
                        answer: "If the end clock time is earlier than the start, the result is shown as negative and an overnight duration is also given, assuming the end falls on the next day. For example, 22:00 to 06:00 gives an overnight duration of 08:00:00.",
                    },
                    {
                        question: "Can I add more than 24 hours?",
                        answer: "Yes. Amounts from 0 to 1,000,000,000 in hours, minutes or seconds are accepted. The resulting clock time wraps around 24 hours and a day offset shows how many days forward or back it moved. Decimals such as 1.5 hours work.",
                    },
                    {
                        question: "Does it account for dates or time zones?",
                        answer: "No. It does plain clock arithmetic on the values you enter, so calendar dates, time zones and daylight saving changes are not considered. Difference mode accepts hour values above 23, which helps when comparing long durations.",
                    },
                ]}
            />
        </>
    );
}
