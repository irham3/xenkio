import type { Metadata } from 'next';
import FontPairingClient from './client';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'Font Pairing Tool',
    description: 'Preview Google Font pairings on headings and body text, then copy the CSS for the combination you like.',
    keywords: 'font pairing, google fonts, font combination, typography tool, font matcher, heading body font, web fonts, css fonts',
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
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
                <FontPairingClient />
            </div>
            <ToolGuide
                title="What does the Font Pairing Tool do?"
                summary="Font Pairing Tool previews 18 preset Google Fonts heading and body pairs in card, article and hero layouts, and copies a CSS snippet for your headings and body text."
                questions={[
                    {
                        question: 'Does the tool contact Google?',
                        answer: 'Not for previews. They use fonts bundled with this site, so they work offline once the page has loaded. The CSS you copy imports from fonts.googleapis.com; self-host the fonts in your project to avoid that.',
                    },
                    {
                        question: 'Can I preview my own text or fonts?',
                        answer: 'No. Previews use fixed sample text and built-in pairs. To test others, paste the CSS into your project and change the family names.',
                    },
                ]}
            />
        </>
    );
}
