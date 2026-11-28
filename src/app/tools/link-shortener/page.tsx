import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import LinkShortenerClient from './client';

const slug = 'link-shortener';

export const metadata: Metadata = {
    title: 'Link Shortener - Create Short URLs Instantly',
    description: 'Shorten long URLs into compact, shareable links with optional custom aliases. Free, no account. Your URL is sent to the v.gd service, which hosts the redirect.',
    keywords: [
        'link shortener',
        'url shortener',
        'short url',
        'custom alias url',
        'v.gd',
        'shorten link',
        'free url shortener',
    ],
    openGraph: {
        title: 'Link Shortener | Xenkio',
        description: 'Shorten any URL into a shareable v.gd link with an optional custom alias. Free, no account.',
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

export default function LinkShortenerPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        'name': 'Link Shortener',
        'applicationCategory': 'UtilitiesApplication',
        'operatingSystem': 'Any',
        'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD',
        },
        'description': tool.description,
        'featureList': [
            'Shorten long URLs into compact links',
            'Optional custom alias support',
            'Short links created and hosted by v.gd',
            'Link history stored locally in your browser',
            'One-click copy for shortened links',
        ],
    };

    return (
        <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            <LinkShortenerClient />
        </div>
    );
}
