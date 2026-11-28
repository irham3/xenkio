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
                summary="Age Calculator takes a date of birth, from 1900 onwards, and a second date, today by default, and returns years, months and days, lifetime totals and the next birthday."
                questions={[
                    {
                        question: 'How are leap day birthdays counted?',
                        answer: 'February 29 birthdays are counted on February 28 in common years, and the calculator flags this under the result.',
                    },
                    {
                        question: 'How accurate are the total hours?',
                        answer: 'Total hours are full calendar days multiplied by 24. Time of birth is ignored, and daylight saving changes do not shift the day count.',
                    },
                ]}
            />
        </div>
    );
}
