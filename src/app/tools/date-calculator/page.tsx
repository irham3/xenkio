import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { DateCalculatorClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'date-calculator';

export const metadata: Metadata = {
    title: 'Date Calculator',
    description:
        'Calculate the exact difference between two dates in years, months, days, hours, and minutes. Add or subtract days, weeks, months, or years from any date.',
    keywords: [
        'date calculator',
        'date difference calculator',
        'days between dates',
        'add days to date',
        'subtract days from date',
        'date duration calculator',
        'how many days between',
        'date math calculator',
        'business days calculator',
        'weekdays between dates',
    ],
};

export default function DateCalculatorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Date Calculator',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Date difference in years, months, and days',
            'Total days, weeks, hours, minutes between dates',
            'Add or subtract days, weeks, months, years',
            'Weekday and weekend day counts',
            'Week number and day of year',
            'Leap year detection',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD is safe
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <DateCalculatorClient />
            </section>
            <ToolGuide
                title="What can the Date Calculator calculate?"
                summary="Date Calculator measures the gap between two dates, or moves a date forward or back by days, weekdays, weeks, months or years, and shows the resulting difference or date."
                questions={[
                    {
                        question: 'Does the weekday count skip public holidays?',
                        answer: 'No. Weekdays means Monday to Friday. Subtract any holidays that fall on weekdays in your range yourself.',
                    },
                    {
                        question: 'What limits apply to adding dates?',
                        answer: 'Amounts are whole numbers from 0 to 100,000, and results must fall in years 1 to 9999. If the target month is shorter, its last day is used.',
                    },
                ]}
            />
        </div>
    );
}
