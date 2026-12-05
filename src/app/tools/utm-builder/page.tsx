import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { UTMBuilderTool } from '@/features/utm-builder/components/utm-builder-tool';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'UTM Builder: Campaign Tracking URLs',
    description:
        'Build UTM parameters for campaign URLs in seconds. Add source, medium, campaign, term, content, and campaign ID with instant preview, copy, and export.',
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
    return (
        <ToolPage
            slug="utm-builder"
            name="UTM Builder"
            category="DeveloperApplication"
            features={[
                'Generate complete UTM tracking URLs',
                'Add utm_source, utm_medium, utm_campaign, utm_term, utm_content, and utm_id',
                'Quick presets for common campaign channels',
                'Instant URL and query preview',
                'Copy and download result',
            ]}
            tool={<UTMBuilderTool />}
        >
            <ToolGuide
                title="What does the UTM Builder do?"
                summary="UTM Builder takes a base URL, source, medium, campaign and optional term, content and ID, and assembles an encoded tracking link to copy or download as text."
                questions={[
                    {
                        question: 'What if my link already has UTM parameters?',
                        answer: 'Existing utm_ parameters are replaced by the form values; other query parameters are kept. Only http and https addresses are accepted, with https:// added if missing.',
                    },
                    {
                        question: 'What should I check before publishing?',
                        answer: 'A link appears even if source, medium or campaign is missing, so check the notice. Spaces become plus signs and capitals are kept as typed.',
                    },
                ]}
            />
        </ToolPage>
    );
}
