import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import MetaTagGeneratorClient from './client';

const slug = 'meta-tag-generator';

export const metadata: Metadata = {
    title: 'Meta Tag Generator: SEO, Open Graph & Twitter Card Tags | Xenkio',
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
    openGraph: {
        title: 'Meta Tag, Open Graph & Twitter Card Generator | Xenkio',
        description: 'Create SEO meta tags, Open Graph tags and Twitter/X Card tags with search and social previews.',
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
        <div className="container mx-auto px-4 py-12 max-w-6xl">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool Header */}
            <div className="text-center mb-16">
                <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-4 tracking-tight">
                    Meta Tag, Open Graph &amp; Twitter Card Generator
                </h1>
                <p className="text-gray-500 max-w-2xl mx-auto leading-relaxed">
                    Write your page title, description and social tags once, check the Google,
                    Facebook and X previews, then copy the HTML into your page head.
                </p>
            </div>

            {/* Feature UI (Client Component) */}
            <MetaTagGeneratorClient />
        </div>
    );
}
