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
                title="What does the Schema Markup Generator create?"
                summary="Schema Markup Generator turns organization, website, article or FAQ details into a schema.org JSON-LD script tag in your browser, warning about missing or invalid fields."
                questions={[
                    {
                        question: "Will FAQ schema give me rich results in Google?",
                        answer: "No. Google stopped showing FAQ rich results on May 7, 2026. FAQPage remains valid schema.org markup, but expect no visual change in Google Search.",
                    },
                    {
                        question: "What happens to empty or relative URLs?",
                        answer: "Empty fields are dropped, and URLs not starting with http or https are left out with a warning. No Google validation runs, so test with a validator.",
                    },
                ]}
            />
        </>
    );
}
