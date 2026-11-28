import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import RobotsTxtGeneratorClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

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
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                {/* Feature UI (Client Component) */}
                <RobotsTxtGeneratorClient />
            </div>
            <ToolGuide
                title={'What does the Robots.txt Generator output?'}
                summary={'Robots.txt Generator builds a robots.txt file from the crawler rules you enter: user-agents, Allow and Disallow paths, an optional crawl delay and sitemap URLs. It previews the text as you edit, lets you copy or download it, and runs entirely in your browser.'}
                steps={[
                    'Start from a preset such as Allow All, WordPress Default or Block AI Bots.',
                    'Edit each rule, choosing a User-agent and adding Allow or Disallow paths.',
                    'Add the full URL of your sitemap.',
                    'Press Download robots.txt and upload it to the root of your site.',
                ]}
                questions={[
                    {
                        question: 'Which crawlers does the Block AI Bots preset cover?',
                        answer: 'It disallows GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, Claude-User, Google-Extended, Applebot-Extended, CCBot, meta-externalagent, PerplexityBot, Perplexity-User, Amazonbot and Bytespider, while allowing other user-agents. Some of these power AI search, so remove any you want to keep.',
                    },
                    {
                        question: 'Does robots.txt keep a page out of Google?',
                        answer: 'Not reliably. Robots.txt controls crawling, and a blocked URL can still be indexed if other pages link to it. To keep a page out of results, let it be crawled and serve a noindex directive, or protect it with a login.',
                    },
                    {
                        question: 'How does the generator clean up my rules?',
                        answer: 'Rules with the same user-agent are merged into one group, paths gain a leading slash if needed, and spaces and # characters are percent-encoded. Sitemap lines that are not absolute http or https URLs are left out with a warning.',
                    },
                ]}
            />
        </>
    );
}
