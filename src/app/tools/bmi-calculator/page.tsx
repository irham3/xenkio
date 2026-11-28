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
                summary="BMI Calculator takes an adult height and weight in metric or imperial units and returns body mass index to one decimal place, with its category, a gauge, the healthy weight range for that height and, outside that range, how much weight separates you from it. The result updates as you type."
                steps={[
                    'Choose Metric (kg / cm) or Imperial (lbs / ft).',
                    'Enter your height.',
                    'Enter your weight and read the BMI result and category.',
                    'Press Clear to reset the fields.',
                ]}
                questions={[
                    {
                        question: 'What formula is used for BMI?',
                        answer: 'BMI is weight in kilograms divided by height in metres squared. Imperial entries are converted first, using 0.45359237 kg per pound and 2.54 cm per inch. For example, 70 kg at 175 cm gives a BMI of 22.9.',
                    },
                    {
                        question: 'Which BMI categories does it use?',
                        answer: 'Below 18.5 is underweight, 18.5 to 24.9 is normal weight, 25 to 29.9 is overweight, 30 to 39.9 is obese and 40 or more is severely obese. The category is based on the rounded figure shown on screen.',
                    },
                    {
                        question: 'Can I use it for a child?',
                        answer: 'No. These categories are meant for adults aged 20 and over and do not apply to children, teenagers or pregnancy. BMI can also overstate body fat in very muscular people, so treat it as a screening figure rather than a diagnosis.',
                    },
                ]}
            />
        </div>
    );
}
