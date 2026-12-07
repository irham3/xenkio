import { Metadata } from 'next';
import { ImageToText } from '@/features/image-to-text/components/image-to-text';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Image to Text: Read Text From a Photo or Screenshot',
    description:
        'Pull the text out of a photo, screenshot or scan and copy it. OCR runs in your browser, so the image never leaves your device.',
    keywords: [
        'image to text',
        'ocr online',
        'extract text from image',
        'screenshot to text',
        'photo to text',
        'scan to text',
        'jpg to text',
        'png to text',
    ],
};

export default function ImageToTextPage() {
    return (
        <ToolPage
            slug="image-to-text"
            name="Image to Text"
            category="MultimediaApplication"
            description="Read the text in a photo, screenshot or scan with OCR that runs in your browser. Copy it or save it as a .txt file."
            features={[
                'Many images at once',
                'Indonesian, English and nine more languages',
                'Copy text or download .txt',
                'Works offline after the first read of a language',
                '100% client-side: images are never uploaded',
            ]}
            tool={<ImageToText />}
        />
    );
}
