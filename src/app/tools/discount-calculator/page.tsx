import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { DiscountCalculatorClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'discount-calculator';

export const metadata: Metadata = {
    title: 'Discount Calculator | How Much After Discount?',
    description: 'Calculate the final price after discount instantly. Supports stacked discounts, tax calculation, and price breakdown. Free, no sign-up required.',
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
    openGraph: {
        title: 'Discount Calculator | Xenkio Tools',
        description: 'Find out the final price after discount. Supports stacked discounts and tax. Instant results, no sign-up.',
        type: 'website',
      images: [
        {
          url: '/og-image.jpg',
          width: 1200,
          height: 630,
          alt: 'Xenkio | Free Browser-Based Tools',
          type: 'image/jpeg',
        },
      ],

    },
};

export default function DiscountCalculatorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Discount Calculator',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Calculate price after discount',
            'Percentage or fixed amount off',
            'Stacked / additional discount',
            'Tax calculation on discounted price',
            'Full price breakdown',
            'Copy results to clipboard',
            'Quick discount presets',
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
                <DiscountCalculatorClient />
            </section>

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
        </div>
    );
}
