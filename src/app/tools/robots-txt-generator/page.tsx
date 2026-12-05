import { Metadata } from 'next';
import { RobotsTxtGenerator } from '@/features/robots-txt-generator/components/robots-txt-generator';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Robots.txt Generator - Create robots.txt Instantly',
    description:
        'Generate robots.txt files visually with presets for WordPress, e-commerce, and AI bot blocking. Download instantly — free, fast, and privacy-focused.',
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
    return (
        <ToolPage
            slug="robots-txt-generator"
            name="Robots.txt Generator"
            category="DeveloperApplication"
            features={[
                'Visual robots.txt builder',
                'Quick presets (WordPress, E-Commerce, Block AI Bots)',
                'Rule checks for sitemap URLs and user-agents',
                'Multiple user-agent rule support',
                'Sitemap URL management',
                'Common user-agent autocomplete',
                'Instant download as robots.txt file',
                'Real-time preview',
            ]}
            tool={<RobotsTxtGenerator />}
        >
            <ToolGuide
                title="What does the Robots.txt Generator output?"
                summary="Robots.txt Generator turns your user-agents, Allow and Disallow paths, optional crawl delay and sitemap URLs into a robots.txt file to copy or download, entirely in your browser."
                questions={[
                    {
                        question: 'Does robots.txt keep a page out of Google?',
                        answer: 'Not reliably. A blocked URL can still be indexed if linked elsewhere. Instead, allow crawling and serve a noindex directive, or require a login.',
                    },
                    {
                        question: 'What does the Block AI Bots preset block?',
                        answer: 'GPTBot, ClaudeBot, Google-Extended, CCBot, PerplexityBot and other AI crawlers, while allowing other user-agents. Some power AI search, so remove any you want to keep.',
                    },
                ]}
            />
        </ToolPage>
    );
}
