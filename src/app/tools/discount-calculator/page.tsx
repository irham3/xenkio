import { Metadata } from 'next';
import { DiscountCalculator } from '@/features/discount-calculator/components/discount-calculator';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Discount Calculator | How Much After Discount?',
    description:
        'Calculate the final price after discount instantly. Supports stacked discounts, tax calculation, and price breakdown. Free, no sign-up required.',
    keywords: [
        'discount calculator',
        'price after discount',
        'calculate discount',
        'sale price calculator',
        'percentage off calculator',
        'stacked discount calculator',
        'berapa harga setelah diskon',
        'kalkulator diskon',
        'online discount calculator',
        'shopping calculator',
    ],
};

export default function DiscountCalculatorPage() {
    return (
        <ToolPage
            slug="discount-calculator"
            name="Discount Calculator"
            category="UtilitiesApplication"
            features={[
                'Calculate price after discount',
                'Percentage or fixed amount off',
                'Stacked / additional discount',
                'Tax calculation on discounted price',
                'Full price breakdown',
                'Copy results to clipboard',
                'Quick discount presets',
            ]}
            tool={<DiscountCalculator />}
        >
            {/* SEO Content */}
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-12 sm:px-8">
                    <div className="grid md:grid-cols-2 gap-8">
                        <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                            <h2 className="text-xl font-semibold text-ink">Stacked discounts</h2>
                            <p>
                                The second discount applies to the already reduced price, so 20% + 10% off is 28% off,
                                not 30%.
                            </p>
                        </div>
                        <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                            <h2 className="text-xl font-semibold text-ink">Formulas</h2>
                            <ul className="list-disc pl-5 space-y-2">
                                <li>Final price: price × (1 − first discount) × (1 − second discount)</li>
                                <li>Effective discount: total saved ÷ original price × 100</li>
                                <li>Tax: added to the discounted price</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
