import { Metadata } from 'next';
import { FaviconGenerator } from '@/features/favicon-generator/components/favicon-generator';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Favicon Generator',
    description:
        'Free online favicon generator. Turn a PNG, JPG, WebP or SVG logo into favicon.ico, Apple touch and Android Chrome icons. Set radius, padding and background.',
};

export default function FaviconGeneratorPage() {
    return (
        <ToolPage
            slug="favicon-generator"
            name="Favicon Generator"
            category="UtilitiesApplication"
            features={[
                'Convert PNG, JPG, WebP or SVG to ICO',
                'Generate Apple Touch Icons',
                'Generate Android Chrome Icons',
                'Custom border radius and padding',
                'Download full set as ZIP',
                'Secure client-side generation',
            ]}
            tool={<FaviconGenerator />}
        >
            <ToolGuide
                title="What files does the Favicon Generator create?"
                summary="Favicon Generator takes a PNG, JPG, WebP or SVG logo and draws, in your browser, a ZIP of PNG and ICO icons, a site.webmanifest and an HTML snippet."
                questions={[
                    {
                        question: 'Which icon sizes are included?',
                        answer: '16 and 32 pixel PNGs, a 180 pixel Apple icon, 192 and 512 pixel Android icons, and favicon.ico with 16, 32 and 48. Apple, Android and ICO are optional.',
                    },
                    {
                        question: 'How do I add the favicon to my website?',
                        answer: 'Unzip into your site root and paste the head-snippet.html tags into the page head. Replace the placeholder app name and theme colors in site.webmanifest.',
                    },
                ]}
            />
        </ToolPage>
    );
}
