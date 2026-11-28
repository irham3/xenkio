import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import RobotsTxtGeneratorClient from './client';

const slug = 'robots-txt-generator';

export const metadata: Metadata = {
    title: 'Robots.txt Generator - Create robots.txt Instantly',
    description: 'Generate robots.txt files visually with presets for WordPress, e-commerce, and AI bot blocking. Download instantly — free, fast, and privacy-focused.',
    keywords: [
        'robots.txt generator',
        'robots.txt creator',
        'robots txt builder',
        'robots.txt maker',
        'create robots.txt',
        'robots.txt file generator',
        'seo robots.txt',
        'block ai bots robots.txt',
        'web crawler control',
    ],
    openGraph: {
        title: 'Robots.txt Generator | Xenkio',
        description: 'Generate robots.txt files visually with presets for WordPress, e-commerce, and AI bot blocking. Free, fast, and privacy-focused.',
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

export default function RobotsTxtGeneratorPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        'name': 'Robots.txt Generator',
        'applicationCategory': 'DeveloperApplication',
        'operatingSystem': 'Any',
        'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD',
        },
        'description': tool.description,
        'featureList': [
            'Visual robots.txt builder',
            'Quick presets (WordPress, E-Commerce, Block AI Bots)',
            'Rule checks for sitemap URLs and user-agents',
            'Multiple user-agent rule support',
            'Sitemap URL management',
            'Common user-agent autocomplete',
            'Instant download as robots.txt file',
            'Real-time preview',
        ],
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            {/* Feature UI (Client Component) */}
            <RobotsTxtGeneratorClient />
        </div>
    );
}
