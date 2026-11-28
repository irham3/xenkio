import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { BmiCalculatorClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'bmi-calculator';

export const metadata: Metadata = {
    title: 'BMI Calculator: Body Mass Index',
    description:
        'Calculate your Body Mass Index (BMI) instantly. Supports metric and imperial units. Get your BMI category, health risk assessment, and healthy weight range.',
    keywords: [
        'BMI calculator',
        'body mass index',
        'calculate BMI',
        'healthy weight',
        'BMI chart',
        'BMI categories',
        'weight health check',
    ],
};

export default function BmiCalculatorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'BMI Calculator',
        applicationCategory: 'HealthApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Metric and imperial unit support',
            'Live BMI calculation',
            'BMI category and health risk assessment',
            'Visual BMI gauge',
            'Healthy weight range for your height',
            'Weight to gain/lose to reach healthy BMI',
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
                <BmiCalculatorClient />
            </section>
            <ToolGuide
                title="What does the BMI Calculator tell you?"
                summary="BMI Calculator takes an adult height and weight in metric or imperial units and returns body mass index to one decimal place, its category and a healthy weight range."
                questions={[
                    {
                        question: 'Which BMI categories does it use?',
                        answer: 'Below 18.5 is underweight, 18.5 to 24.9 normal weight, 25 to 29.9 overweight, 30 to 39.9 obese, and 40 or more severely obese.',
                    },
                    {
                        question: 'Can I use it for a child?',
                        answer: 'No. Categories are for adults 20 and over, not children, teenagers or pregnancy. BMI can overstate fat in muscular people, so it is screening, not diagnosis.',
                    },
                ]}
            />
        </div>
    );
}
