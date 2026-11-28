import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import LinkShortenerClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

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
        <>
            <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />


                <LinkShortenerClient />
            </div>
            <ToolGuide
                title="How does the Link Shortener work?"
                summary="Link Shortener sends a long http or https address to the v.gd service and returns a short v.gd link you can copy. An optional custom alias sets the ending of that link. Your browser keeps a list of recent results, while the redirect itself is hosted by v.gd."
                steps={[
                    'Paste the full long URL.',
                    'Add a custom alias if you want a readable ending.',
                    'Press Shorten URL.',
                    'Copy the short link from the result or from History.',
                ]}
                questions={[
                    {
                        question: 'What rules apply to a custom alias?',
                        answer: 'An alias must be 5 to 30 characters using letters, numbers or underscores, so hyphens and spaces are rejected. v.gd can still refuse an alias, for example if someone already uses it, and its error message is shown so you can try another.',
                    },
                    {
                        question: 'Is it private?',
                        answer: 'No. v.gd receives your long URL, alias and IP address, and anyone who knows or guesses the short link can open it. URLs containing a username or password are blocked. Avoid shortening reset links, shared documents or anything else that grants access.',
                    },
                    {
                        question: 'Can I edit or delete a short link?',
                        answer: 'Not from this tool. Removing an entry from History only clears it from this browser, which keeps the 20 most recent links, and the short URL keeps redirecting. If v.gd reports a rate limit, wait a few minutes before trying again.',
                    },
                ]}
            />
        </>
    );
}
