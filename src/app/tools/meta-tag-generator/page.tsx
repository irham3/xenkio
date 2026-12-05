import { Metadata } from 'next';
import { MetaTagGenerator } from '@/features/meta-tag-generator/components/meta-tag-generator';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Meta Tag Generator',
    description:
        'Generate HTML meta tags, Open Graph tags and Twitter/X Card tags in one place, with Google, Facebook and X previews. Free and runs in your browser.',
    keywords: [
        'meta tag generator',
        'seo meta tags',
        'open graph generator',
        'twitter card generator',
        'twitter card meta tags',
        'x card generator',
        'og tags generator',
        'facebook link preview',
        'meta description generator',
        'html meta tags',
        'seo tools',
        'social media meta tags',
    ],
};

export default function MetaTagGeneratorPage() {
    return (
        <ToolPage
            slug="meta-tag-generator"
            name="Meta Tag Generator"
            category="DeveloperApplication"
            features={[
                'SEO meta tag generation',
                'Open Graph tags for Facebook and LinkedIn',
                'Twitter/X summary, large image, player and app cards',
                'Google, Facebook and X previews',
                'Character counts and required field checks',
                'Quick presets for common page types',
                'Copy and download',
            ]}
            tool={<MetaTagGenerator />}
        >
            <ToolGuide
                title={'What does the Meta Tag Generator produce?'}
                summary={
                    'Meta Tag Generator turns a title, description, URLs and image details into HTML head tags, including canonical, Open Graph and Twitter/X tags, with previews, built in your browser.'
                }
                questions={[
                    {
                        question: 'Why is my image URL missing from the output?',
                        answer: 'Image, canonical and player addresses must be absolute http or https URLs. Relative paths such as /og.jpg are left out with a warning. Image width and height must be whole pixels.',
                    },
                    {
                        question: 'Must I fill in the social fields?',
                        answer: 'No. Empty Open Graph fields reuse the page title, description and canonical URL. Empty X fields then reuse the Open Graph values, including the image.',
                    },
                ]}
            />
        </ToolPage>
    );
}
