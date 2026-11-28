import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import HypothesisTestClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'hypothesis-test';

export const metadata: Metadata = {
    title: 'Statistical Hypothesis Test',
    description:
        'Online statistical hypothesis test calculator: t-test, z-test, chi-square, ANOVA, Pearson correlation. Paste data from Excel, processed in browser, no upload.',
    keywords: [
        'hypothesis test',
        'hypothesis testing',
        't-test',
        'z-test',
        'chi-square test',
        'one-way anova',
        'paired t test',
        'pearson correlation',
        'research statistics',
        'online statistical test',
        'hypothesis calculator',
        'statistical significance',
    ],
};

export default function HypothesisTestPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Hypothesis Test Calculator',
        applicationCategory: 'EducationApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'One-Sample & Two-Sample t-Test',
            'Paired t-Test',
            'One-Sample & Two-Sample Z-Test',
            'Chi-Square Goodness-of-Fit',
            'Chi-Square Test of Independence',
            'One-Way ANOVA',
            'Pearson Correlation',
            'Paste data directly from Excel',
            'Automatic descriptive statistics',
            'Effect sizes and confidence intervals',
        ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                <HypothesisTestClient />
            </div>
            <ToolGuide
                title="Which tests does the Hypothesis Test calculator run?"
                summary="Hypothesis Test calculator runs t-tests, z-tests, chi-square tests, one-way ANOVA or Pearson correlation on typed or pasted numbers, returning statistic, p-value, critical value and decision in your browser."
                questions={[
                    {
                        question: 'Does the two-sample t-test use Welch or pooled variance?',
                        answer: "Welch by default, which does not assume equal variances; pooled is optional. Cohen's d uses the pooled standard deviation.",
                    },
                    {
                        question: 'When will the chi-square result carry a warning?',
                        answer: 'When any expected count is below 5. The independence test applies no Yates correction. Goodness-of-fit requires observed and expected totals to match within 0.1 percent.',
                    },
                ]}
            />
        </>
    );
}
