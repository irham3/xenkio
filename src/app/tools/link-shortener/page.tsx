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
                summary="Link Shortener sends a long http or https URL to the v.gd service and returns a short link, with an optional alias of 5 to 30 letters, numbers or underscores."
                questions={[
                    {
                        question: 'Is it private?',
                        answer: 'No. v.gd receives your URL, alias and IP address, and anyone who knows or guesses the short link can open it. Avoid shortening links that grant access. URLs with usernames or passwords are blocked.',
                    },
                    {
                        question: 'Can I edit or delete a short link?',
                        answer: "Not from this tool. Removing a History entry only clears this browser's list of the 20 most recent links; the short URL keeps redirecting.",
                    },
                ]}
            />
        </>
    );
}
