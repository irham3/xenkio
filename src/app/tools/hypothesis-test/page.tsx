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
                summary="Hypothesis Test calculator takes numbers typed into a form or pasted from a spreadsheet and runs t-tests, z-tests, chi-square tests, one-way ANOVA or Pearson correlation. It returns the test statistic, p-value, critical value and a reject or fail to reject decision, calculated in your browser."
                steps={[
                    'Pick a test category, then choose the specific test.',
                    'Set the Significance Level to 0.01, 0.05 or 0.10, plus the alternative hypothesis where the test asks for one.',
                    'Enter data in Form mode or switch to Paste for spreadsheet columns.',
                    'Press Calculate to see the statistics and conclusion.',
                ]}
                questions={[
                    {
                        question: 'Does the two-sample t-test use Welch or pooled variance?',
                        answer: "Welch is the default, which does not assume the two groups have equal variances. Tick the pooled variance option to run the equal-variance version instead. Cohen's d is reported with the pooled standard deviation, together with a confidence interval for the difference between means.",
                    },
                    {
                        question: 'What effect sizes are reported?',
                        answer: "The t and z tests report Cohen's d. Chi-square goodness-of-fit reports Cohen's w, the independence test reports Cramér's V, and one-way ANOVA reports eta squared with a full between and within groups table. Pearson correlation shows r and r squared.",
                    },
                    {
                        question: 'When will the chi-square result carry a warning?',
                        answer: 'A warning appears when any expected count is below 5, because the approximation may be unreliable. The independence test does not apply the Yates continuity correction and says so for 2x2 tables. Goodness-of-fit requires observed and expected totals to match within 0.1 percent.',
                    },
                ]}
            />
        </>
    );
}
