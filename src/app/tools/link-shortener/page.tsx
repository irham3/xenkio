import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import LinkShortenerClient from './client';

const slug = 'link-shortener';

export const metadata: Metadata = {
    title: 'Link Shortener - Create Short URLs Instantly | Xenkio',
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
        <div className="container mx-auto px-4 py-12 max-w-4xl">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <div className="text-center mb-16">
                <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-4 tracking-tight">
                    Link Shortener
                </h1>
                <p className="text-gray-500 max-w-2xl mx-auto leading-relaxed">
                    Turn long URLs into short links with an optional custom alias, no account required.
                    The links are created and hosted by v.gd, so the URL you shorten is sent to that service.
                </p>
            </div>

            <LinkShortenerClient />
        </div>
    );
}
