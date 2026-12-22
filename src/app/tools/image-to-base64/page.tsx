import { Metadata } from 'next';
import { ImageToBase64 } from '@/features/image-to-base64/components/image-to-base64';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Image to Base64 Converter | Free Online Tool',
    description:
        'Convert images to Base64 encoded strings instantly. Support for PNG, JPG, WebP, SVG, and more. Generate HTML and CSS snippets for easy embedding.',
    keywords: [
        'image to base64',
        'convert image to base64',
        'online image to base64',
        'base64 image converter',
        'png to base64',
        'jpg to base64',
    ],
};

export default function ImageToBase64Page() {
    return (
        <ToolPage
            slug="image-to-base64"
            name="Image to Base64 Converter"
            category="MultimediaApplication"
            description="Convert images to Base64 encoded strings instantly. Free online tool with support for various image formats."
            features={[
                'Convert PNG to Base64',
                'Convert JPG to Base64',
                'Convert SVG to Base64',
                'Generate HTML img snippets',
                'Generate CSS background-image code',
            ]}
            tool={<ImageToBase64 />}
        >
            <GuideSection title="When to inline an image">
                <ul className="list-disc space-y-2 pl-5">
                    <li>A data URL saves one HTTP request, which suits small icons and logos.</li>
                    <li>Base64 text is about a third larger than the original file.</li>
                    <li>Keep large images as separate files so they can be cached and do not bloat HTML or CSS.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
