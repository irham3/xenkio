import { Metadata } from 'next';
import { PercentageCalculator } from '@/features/percentage-calculator/components/percentage-calculator';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Percentage Calculator: Percent Of and Change',
    description:
        'Calculate percentages instantly: find percent of a number, percentage share, percent change, and percentage increase or decrease.',
    keywords: [
        'percentage calculator',
        'percent calculator',
        'calculate percentage',
        'percentage increase calculator',
        'percentage decrease calculator',
        'percent change calculator',
        'what percent calculator',
        'online percentage calculator',
    ],
};

export default function PercentageCalculatorPage() {
    return (
        <ToolPage
            slug="percentage-calculator"
            name="Percentage Calculator"
            category="UtilitiesApplication"
            features={[
                'Find what a percentage of a number equals',
                'Find what percent one number is of another',
                'Calculate percentage increase or decrease',
                'Add or subtract a percentage from a value',
                'Find the whole value from a part and its percentage',
                'Copy results instantly',
            ]}
            tool={<PercentageCalculator />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-12 sm:px-8">
                    <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-gray-600">
                        <h2 className="text-xl font-semibold text-ink">How percentage math works</h2>
                        <p>To find 20% of 150, multiply 150 by 0.20, which gives 30.</p>
                        <p>
                            Percent change subtracts the old value from the new one, divides by the absolute old value,
                            then multiplies by 100.
                        </p>
                        <p>A starting value of zero has no percent change.</p>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
