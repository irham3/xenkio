import { Metadata } from 'next';
import { SchemaGenerator } from '@/features/schema-generator/components/schema-generator';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Schema Markup Generator',
    description:
        'Generate schema markup in JSON-LD format for Organization, Website, Article, and FAQ pages. Runs in your browser.',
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
    return (
        <ToolPage
            slug="schema-generator"
            name="Schema Markup Generator"
            category="DeveloperApplication"
            features={[
                'JSON-LD output for Organization schema',
                'Website schema with optional SearchAction markup',
                'Article schema fields for SEO metadata',
                'FAQ schema builder with dynamic question items',
                'Instant copy and download',
                'Real-time schema preview',
            ]}
            tool={<SchemaGenerator />}
        >
            <ToolGuide
                title="What does the Schema Markup Generator create?"
                summary="Schema Markup Generator turns organization, website, article or FAQ details into a schema.org JSON-LD script tag in your browser, warning about missing or invalid fields."
                questions={[
                    {
                        question: 'Will FAQ schema give me rich results in Google?',
                        answer: 'No. Google stopped showing FAQ rich results on May 7, 2026. FAQPage remains valid schema.org markup, but expect no visual change in Google Search.',
                    },
                    {
                        question: 'What happens to empty or relative URLs?',
                        answer: 'Empty fields are dropped, and URLs not starting with http or https are left out with a warning. No Google validation runs, so test with a validator.',
                    },
                ]}
            />
        </ToolPage>
    );
}
