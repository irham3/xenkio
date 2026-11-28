import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { AgeCalculatorClient } from './client';
import { notFound } from 'next/navigation';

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
    openGraph: {
        title: 'Age Calculator | Xenkio Tools',
        description:
            'Calculate your exact age instantly. See years, months, days, and fun facts about your birth date.',
        type: 'website',
    },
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


        </div>
    );
}
