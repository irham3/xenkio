import { Metadata } from 'next';
import { BmiCalculator } from '@/features/bmi-calculator/components/bmi-calculator';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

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
    return (
        <ToolPage
            slug="bmi-calculator"
            name="BMI Calculator"
            category="HealthApplication"
            features={[
                'Metric and imperial unit support',
                'Live BMI calculation',
                'BMI category and health risk assessment',
                'Visual BMI gauge',
                'Healthy weight range for your height',
                'Weight to gain/lose to reach healthy BMI',
            ]}
            tool={<BmiCalculator />}
        >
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
        </ToolPage>
    );
}
