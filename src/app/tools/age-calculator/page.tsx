import { Metadata } from 'next';
import { AgeCalculator } from '@/features/age-calculator/components/age-calculator';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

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
    return (
        <ToolPage
            slug="age-calculator"
            name="Age Calculator"
            category="UtilitiesApplication"
            features={[
                'Exact age in years, months, and days',
                'Total days, weeks, months, hours lived',
                'Next birthday countdown',
                'Day of birth',
                'Birthstone and birth season',
                'Leap year detection',
            ]}
            tool={<AgeCalculator />}
        >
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
        </ToolPage>
    );
}
