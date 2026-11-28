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
                title="What does the Robots.txt Generator output?"
                summary="Robots.txt Generator turns your user-agents, Allow and Disallow paths, optional crawl delay and sitemap URLs into a robots.txt file to copy or download, entirely in your browser."
                questions={[
                    {
                        question: "Does robots.txt keep a page out of Google?",
                        answer: "Not reliably. A blocked URL can still be indexed if linked elsewhere. Instead, allow crawling and serve a noindex directive, or require a login.",
                    },
                    {
                        question: "What does the Block AI Bots preset block?",
                        answer: "GPTBot, ClaudeBot, Google-Extended, CCBot, PerplexityBot and other AI crawlers, while allowing other user-agents. Some power AI search, so remove any you want to keep.",
                    },
                ]}
            />
        </>
    );
}
