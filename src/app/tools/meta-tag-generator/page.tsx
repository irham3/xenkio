import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import MetaTagGeneratorClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'meta-tag-generator';

export const metadata: Metadata = {
    title: 'Meta Tag Generator',
    description: 'Generate HTML meta tags, Open Graph tags and Twitter/X Card tags in one place, with Google, Facebook and X previews. Free and runs in your browser.',
    keywords: [
        'meta tag generator',
        'seo meta tags',
        'open graph generator',
        'twitter card generator',
        'twitter card meta tags',
        'x card generator',
        'og tags generator',
        'facebook link preview',
        'meta description generator',
        'html meta tags',
        'seo tools',
        'social media meta tags',
    ],
};

export default function MetaTagGeneratorPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        'name': 'Meta Tag Generator',
        'applicationCategory': 'DeveloperApplication',
        'operatingSystem': 'Any',
        'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD',
        },
        'description': tool.description,
        'featureList': [
            'SEO meta tag generation',
            'Open Graph tags for Facebook and LinkedIn',
            'Twitter/X summary, large image, player and app cards',
            'Google, Facebook and X previews',
            'Character counts and required field checks',
            'Quick presets for common page types',
            'Copy and download',
        ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                {/* Feature UI (Client Component) */}
                <MetaTagGeneratorClient />
            </div>
            <ToolGuide
                title={'What does the Meta Tag Generator produce?'}
                summary={'Meta Tag Generator turns a page title, description, URLs and image details into a block of HTML head tags: standard SEO tags, a canonical link, Open Graph properties and Twitter/X card tags. It shows Google, Facebook and X previews, and builds everything in your browser.'}
                steps={[
                    'Choose one of the Quick presets, such as Blog Post or E-Commerce, if one fits.',
                    'Fill in Page title, Meta description and Canonical URL under Basic SEO.',
                    'Add an OG image URL and pick a Card type for X.',
                    'Press Copy or Download meta-tags.html and paste the tags into your page head.',
                ]}
                questions={[
                    {
                        question: 'Do I need to fill in the Open Graph and X fields separately?',
                        answer: 'No. Empty Open Graph fields reuse the page title, meta description and canonical URL. Empty X fields then reuse the Open Graph values, including the image. Fill in the separate fields only when a social card should read differently from the search result.',
                    },
                    {
                        question: 'How long should the title and meta description be?',
                        answer: 'The form recommends 30 to 60 characters for the page title and 120 to 160 for the meta description, with a live character count on both. These are guides for how much text search results tend to show, not hard limits.',
                    },
                    {
                        question: 'Why is my image URL missing from the output?',
                        answer: 'Image, canonical and player addresses must be absolute URLs starting with http or https. A relative path such as /og.jpg is left out of the generated code and listed as a warning. Image width and height must be whole numbers of pixels.',
                    },
                ]}
            />
        </>
    );
}
