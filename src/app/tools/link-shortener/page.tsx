import { Metadata } from 'next';
import { LinkShortenerTool } from '@/features/link-shortener/components/link-shortener-tool';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Link Shortener - Create Short URLs Instantly',
    description:
        'Shorten long URLs into compact links with optional custom aliases, then edit or delete them later with your edit key. Free, no account. Xenkio stores the URL so the link can redirect.',
    keywords: [
        'link shortener',
        'url shortener',
        'short url',
        'custom alias url',
        'edit short link',
        'shorten link',
        'free url shortener',
    ],
};

export default function LinkShortenerPage() {
    return (
        <ToolPage
            slug="link-shortener"
            name="Link Shortener"
            category="UtilitiesApplication"
            features={[
                'Shorten long URLs into compact links',
                'Optional custom alias support',
                'Short links hosted by Xenkio at xenkio.com/s/',
                'Edit the destination or delete a link with your edit key',
                'Your list of links and their edit keys kept in your browser',
                'One-click copy for shortened links',
            ]}
            tool={<LinkShortenerTool />}
            toolClassName="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8"
        >
            <ToolGuide
                title="How does the Link Shortener work?"
                summary="Link Shortener stores a long http or https URL on Xenkio and gives you a short link at xenkio.com/s/ with an optional alias. The edit key it returns lets you change the destination or delete the link later."
                questions={[
                    {
                        question: 'Is it private?',
                        answer: 'No. Xenkio stores the URL and alias on its servers, and anyone who knows or guesses the short link can open it. Avoid shortening links that grant access. URLs with usernames or passwords are blocked.',
                    },
                    {
                        question: 'Can I edit or delete a short link?',
                        answer: 'Yes. When the link is created you get an edit key. This browser keeps it with your list of links, and you can copy it to manage the link elsewhere. Without the key nobody can change the link, including you, so save it.',
                    },
                    {
                        question: 'What can I use in an alias?',
                        answer: 'Anything a web address allows in one path segment: letters, numbers, hyphens, dots and more, up to 200 characters. Slashes, question marks, hashes, backslashes and control characters are refused. Aliases are case-sensitive.',
                    },
                    {
                        question: 'How do I report an abusive short link?',
                        answer: 'Open an issue at github.com/irham3/xenkio/issues with the short link and what is wrong with it. Links used for phishing or malware are removed.',
                    },
                    {
                        question: 'Does it work offline?',
                        answer: 'No. Creating, editing and deleting talk to Xenkio, and a short link only redirects while the site is reachable.',
                    },
                ]}
            />
        </ToolPage>
    );
}
