import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { AgeCalculatorClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'age-calculator';

export const metadata: Metadata = {
    title: 'Age Calculator | Free Online Exact Age Calculator',
    description:
        'Calculate your exact age in years, months, and days from your date of birth. See total days, weeks, hours lived and countdown to your next birthday.',
    keywords: [
        'age calculator',
        'calculate age',
        'how old am I',
        'exact age calculator',
        'birthday calculator',
        'date of birth calculator',
        'age in days',
        'age in months',
        'next birthday countdown',
        'online age calculator',
    ],
};

export default function AgeCalculatorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Age Calculator',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Exact age in years, months, and days',
            'Total days, weeks, months, hours lived',
            'Next birthday countdown',
            'Day of birth',
            'Birthstone and birth season',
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
                <AgeCalculatorClient />
            </section>


            <ToolGuide
                title="What does the Age Calculator work out?"
                summary="Age Calculator takes a date of birth and a second date, today by default, and returns the age between them in years, months and days. It also lists total months, weeks, days and hours lived, the next birthday with a countdown, the weekday of birth, birthstone, season and leap year status."
                steps={[
                    'Enter your Date of Birth, from 1900 onwards.',
                    'Keep today in Age on, or pick another date to see your age on that day.',
                    'Read the age, the next birthday countdown and the totals below it.',
                    'Press Clear to start again.',
                ]}
                questions={[
                    {
                        question: 'How are leap day birthdays counted?',
                        answer: 'People born on February 29 have their birthday counted on February 28 in common years. The calculator flags this under the result. Leap years follow the Gregorian rule: divisible by 4, except century years that are not divisible by 400.',
                    },
                    {
                        question: 'How accurate are the total hours?',
                        answer: 'Total hours equal the number of full calendar days multiplied by 24. The tool works from dates only, so it ignores your time of birth. Daylight saving changes do not shift the day count.',
                    },
                    {
                        question: 'Is my date of birth sent anywhere?',
                        answer: 'No. The calculation runs in your browser and the page does not upload the dates you enter. Results appear on the same page as soon as both date fields hold a valid date.',
                    },
                ]}
            />
        </div>
    );
}
