import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import SitemapGeneratorClient from './client';

const slug = 'sitemap-generator';

export const metadata: Metadata = {
    title: 'Sitemap Generator - Create XML Sitemap Instantly',
    description: 'Generate valid XML sitemaps for search engines in seconds. Add URLs, set priority and change frequency, then copy or download sitemap.xml locally.',
    keywords: [
        'sitemap generator',
        'xml sitemap generator',
        'create sitemap.xml',
        'seo sitemap tool',
        'website sitemap builder',
        'google sitemap generator',
        'sitemap.xml creator',
    ],
    openGraph: {
        title: 'Sitemap Generator | Xenkio',
        description: 'Generate valid XML sitemaps for search engines. Free, fast, and privacy-focused.',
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

export default function SitemapGeneratorPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        'name': 'Sitemap Generator',
        'applicationCategory': 'DeveloperApplication',
        'operatingSystem': 'Any',
        'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD',
        },
        'description': tool.description,
        'featureList': [
            'XML sitemap generation',
            'Bulk URL path import',
            'URL encoding, duplicate removal and sitemap limit checks',
            'Priority and change frequency controls',
            'Optional last modified dates',
            'Quick presets for common site structures',
            'Instant copy and download as sitemap.xml',
            'Real-time preview',
        ],
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            <SitemapGeneratorClient />
        </div>
    );
}
