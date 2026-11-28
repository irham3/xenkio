import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ToolGuide } from '@/components/tools/tool-guide';
import { notFound } from 'next/navigation';
import UTMBuilderClient from './client';

const slug = 'utm-builder';

export const metadata: Metadata = {
    title: 'UTM Builder: Campaign Tracking URLs',
    description: 'Build UTM parameters for campaign URLs in seconds. Add source, medium, campaign, term, content, and campaign ID with instant preview, copy, and export.',
    keywords: [
        'utm builder',
        'utm parameter generator',
        'campaign url builder',
        'google analytics utm',
        'marketing url tracker',
        'utm source medium campaign',
    ],
};

export default function UTMBuilderPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        'name': 'UTM Builder',
        'applicationCategory': 'DeveloperApplication',
        'operatingSystem': 'Any',
        'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD',
        },
        'description': tool.description,
        'featureList': [
            'Generate complete UTM tracking URLs',
            'Add utm_source, utm_medium, utm_campaign, utm_term, utm_content, and utm_id',
            'Quick presets for common campaign channels',
            'Instant URL and query preview',
            'Copy and download result',
        ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />


                <UTMBuilderClient />
            </div>
            <ToolGuide
                title="What does the UTM Builder do?"
                summary="UTM Builder adds campaign tracking parameters to a web address. Enter a base URL with a source, medium and campaign, plus optional term, content and campaign ID, and it assembles an encoded link as you type. The result can be copied or downloaded as a text file."
                steps={[
                    "Optionally apply a quick preset such as Email Newsletter or Paid Ads.",
                    "Enter the base URL.",
                    "Fill in Source, Medium and Campaign, then any optional fields.",
                    "Copy the generated URL or download it as .txt.",
                ]}
                questions={[
                    {
                        question: "What happens if my link already has UTM parameters?",
                        answer: "Existing parameters beginning with utm_ are removed and replaced by the ones in the form. Other query parameters are kept with their original encoding. If you type an address without a scheme, https:// is added, and only http and https web addresses are accepted.",
                    },
                    {
                        question: "Which UTM parameters are required?",
                        answer: "The form marks utm_source, utm_medium and utm_campaign as required and lists any still missing. It still shows a link once the base URL is valid, so check the notice before publishing. utm_term, utm_content and utm_id are optional.",
                    },
                    {
                        question: "How are spaces in campaign names encoded?",
                        answer: "The values are URL encoded, and a space becomes a plus sign. Capital letters are kept exactly as typed, and analytics tools often treat Email and email as different values, so settle on one naming style such as lowercase with underscores.",
                    },
                ]}
            />
        </>
    );
}
