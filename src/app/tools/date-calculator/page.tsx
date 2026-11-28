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
                summary="Date Calculator measures the gap between two dates, or moves a date forward or back by a number of days, weekdays, weeks, months or years. A difference is shown in years, months and days, with totals and a weekday count. Added or subtracted dates come with weekday, ISO week number and day of year."
                steps={[
                    'Choose Date Difference or Add / Subtract.',
                    'Enter the Start Date, plus the End Date or an amount and unit.',
                    'Tick Include the end date if both ends should count.',
                    'Read the result and the totals.',
                ]}
                questions={[
                    {
                        question: 'Does the weekday count skip public holidays?',
                        answer: 'No. Weekdays means Monday to Friday, and public holidays are not removed. If you need working days for a particular country, subtract the holidays that fall on weekdays inside your range yourself.',
                    },
                    {
                        question: 'What is one month after January 31?',
                        answer: 'The result is the last day of February, the 28th or 29th depending on the year. When the target month is shorter than the starting day, the calculator uses the final day of that month.',
                    },
                    {
                        question: 'What limits apply to adding dates?',
                        answer: 'The amount must be a whole number from 0 to 100,000, and the resulting date must fall between the years 1 and 9999. Choose Subtract to count backwards instead of typing a negative number.',
                    },
                ]}
            />
        </div>
    );
}
