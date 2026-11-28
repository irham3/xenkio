import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import UTMBuilderClient from './client';

const slug = 'utm-builder';

export const metadata: Metadata = {
    title: 'UTM Builder - Create Campaign Tracking URLs Instantly',
    description: 'Build UTM parameters for campaign URLs in seconds. Add source, medium, campaign, term, content, and campaign ID with instant preview, copy, and export.',
    keywords: [
        'utm builder',
        'utm parameter generator',
        'campaign url builder',
        'google analytics utm',
        'marketing url tracker',
        'utm source medium campaign',
    ],
    openGraph: {
        title: 'UTM Builder | Xenkio',
        description: 'Create trackable campaign URLs using UTM parameters. Fast, free, and privacy-focused.',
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

export default function UTMBuilderPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        'name': 'UTM Builder',
        'applicationCategory': 'DeveloperApplication',
        'operatingSystem': 'Any',
        'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD',
        },
        'description': tool.description,
        'featureList': [
            'Generate complete UTM tracking URLs',
            'Add utm_source, utm_medium, utm_campaign, utm_term, utm_content, and utm_id',
            'Quick presets for common campaign channels',
            'Instant URL and query preview',
            'Copy and download result',
        ],
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            <UTMBuilderClient />
        </div>
    );
}
