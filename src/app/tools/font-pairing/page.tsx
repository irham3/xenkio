import type { Metadata } from 'next';
import FontPairingClient from './client';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
    title: 'Font Pairing Tool',
    description: 'Preview Google Font pairings on headings and body text, then copy the CSS for the combination you like.',
    keywords: 'font pairing, google fonts, font combination, typography tool, font matcher, heading body font, web fonts, css fonts',
    openGraph: {
        title: 'Font Pairing Tool | Xenkio Tools',
        description: 'Find perfect Google Font combinations for your designs. Preview and copy CSS instantly.',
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

export default function FontPairingPage() {
    const tool = TOOLS.find(t => t.slug === 'font-pairing');

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        'name': tool.title,
        'description': tool.description,
        'applicationCategory': 'DesignApplication',
        'operatingSystem': 'Any',
        'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD',
        },
        'featureList': [
            'Curated Google Font pairings',
            'Real-time font preview',
            'Multiple preview layouts',
            'CSS snippet export',
            'Category-based filtering',
        ],
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <FontPairingClient />
        </div>
    );
}
