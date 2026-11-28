import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TOOLS } from '@/data/tools';
import SchemaGeneratorClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'schema-generator';

export const metadata: Metadata = {
    title: 'Schema Markup Generator',
    description: 'Generate schema markup in JSON-LD format for Organization, Website, Article, and FAQ pages. Runs in your browser.',
    keywords: [
        'schema markup generator',
        'json ld generator',
        'structured data generator',
        'faq schema generator',
        'article schema',
        'organization schema',
        'seo schema tool',
    ],
};

export default function SchemaGeneratorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        'name': 'Schema Markup Generator',
        'applicationCategory': 'DeveloperApplication',
        'operatingSystem': 'Any',
        'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD',
        },
        'description': tool.description,
        'featureList': [
            'JSON-LD output for Organization schema',
            'Website schema with optional SearchAction markup',
            'Article schema fields for SEO metadata',
            'FAQ schema builder with dynamic question items',
            'Instant copy and download',
            'Real-time schema preview',
        ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                <SchemaGeneratorClient />
            </div>
            <ToolGuide
                title={'What does the Schema Markup Generator create?'}
                summary={'Schema Markup Generator takes details about an organization, website, article or FAQ page and produces a JSON-LD script tag using schema.org types. The preview updates as you type, warns about missing or invalid fields, and builds the markup in your browser.'}
                steps={[
                    'Choose Organization, Website, Article or FAQ.',
                    'Fill in the fields, adding question and answer pairs for an FAQ.',
                    'Review any warnings under the preview.',
                    'Press Copy or Download schema-markup.html and add the script to your page.',
                ]}
                questions={[
                    {
                        question: 'Will FAQ schema give me rich results in Google?',
                        answer: 'No. Google stopped showing FAQ rich results on May 7, 2026. FAQPage remains valid schema.org markup that describes your questions and answers, but you should not expect a visual change in Google Search. Only items with both a question and an answer are included.',
                    },
                    {
                        question: 'How do I add a site search action to Website schema?',
                        answer: 'Enter an absolute search URL containing {search_term_string}, such as https://example.com/search?q={search_term_string}. Without that placeholder the action is omitted. Google retired the sitelinks search box in November 2024, so the action no longer changes its results.',
                    },
                    {
                        question: 'What happens to empty or relative URL fields?',
                        answer: 'Empty fields are dropped from the JSON-LD. URLs must be absolute and start with http or https, otherwise they are left out and a warning names the field. The generator does not run Google validation, so test the page with a rich results or schema validator.',
                    },
                ]}
            />
        </>
    );
}
