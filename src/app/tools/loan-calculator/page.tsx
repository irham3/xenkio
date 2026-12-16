import { Metadata } from 'next';
import { LoanCalculator } from '@/features/loan-calculator/components/loan-calculator';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Loan and Mortgage Calculator | Monthly Payment',
    description:
        'Work out the monthly payment, total interest and amortization table of a fixed-rate loan or mortgage, in IDR, USD and other currencies. Export it as CSV.',
    keywords: [
        'loan calculator',
        'mortgage calculator',
        'amortization table',
        'monthly payment calculator',
        'kalkulator kpr',
        'simulasi cicilan',
    ],
    alternates: { canonical: '/tools/loan-calculator' },
};

export default function LoanCalculatorPage() {
    return (
        <ToolPage
            slug="loan-calculator"
            name="Loan and Mortgage Calculator"
            category="FinanceApplication"
            description="Monthly payment, total interest and amortization table of a fixed-rate loan."
            features={[
                'Monthly payment, total paid and total interest',
                'Month-by-month amortization table',
                'CSV export',
                'IDR, USD and other currencies',
            ]}
            tool={<LoanCalculator />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">How the payment is worked out</h2>
                    <p className="max-w-[65ch]">
                        Monthly payment = P × r ÷ (1 − (1 + r)^−n), where P is the amount borrowed, r the yearly rate
                        divided by 12 and n the number of months. At 0% it is simply P ÷ n. This assumes one fixed rate
                        and leaves out fees, insurance and taxes, so a lender’s figure can differ.
                    </p>
                </div>
            </section>
        </ToolPage>
    );
}
