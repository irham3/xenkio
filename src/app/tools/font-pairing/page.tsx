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
                summary="Font Pairing Tool previews 18 preset heading and body combinations from Google Fonts in card, article and hero layouts. You can filter pairs by category, change the heading size, pick one at random and copy a CSS snippet that imports both families and assigns them to your headings and body text."
                steps={[
                    'Filter the Font pairs list by category, or press Random pair.',
                    'Switch between the card, article and hero layouts.',
                    'Move the size slider to test headings from 20 to 64 pixels.',
                    'Press Copy CSS and paste the snippet into your stylesheet.',
                ]}
                questions={[
                    {
                        question: 'Which categories of pairs are there?',
                        answer: 'The five categories are Serif + Sans, Sans + Sans, Serif + Serif, Display + Sans and Mono + Sans. Choosing one narrows the list, and Random pair then draws only from the pairs left in that category.',
                    },
                    {
                        question: 'Does the tool contact Google?',
                        answer: 'Yes. Previews load fonts from fonts.googleapis.com and fonts.gstatic.com, so Google receives your IP address. The copied CSS imports from the same host. Download and self-host the font files if your site should avoid that request.',
                    },
                    {
                        question: 'Can I preview my own text or fonts?',
                        answer: 'No. The previews use fixed sample text and the built-in list of pairs. To test other families or your own copy, paste the CSS into your project and change the family names there.',
                    },
                ]}
            />
        </>
    );
}
