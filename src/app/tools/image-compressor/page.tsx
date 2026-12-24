import { ImageCompressorClient } from './client';
import { Metadata } from 'next';
import { GuideSection, ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { SizeLinks } from '@/features/size-pages/components/size-links';

export const metadata: Metadata = {
    title: 'Image Compressor',
    description:
        'Compress JPG, PNG and WebP images in your browser with quality and size controls, then download them individually or as a ZIP.',
};

export default function ImageCompressorPage() {
    return (
        <ToolPage
            slug="image-compressor"
            name="Image Compressor"
            category="UtilitiesApplication"
            description="Compress JPG, PNG and WebP images in your browser with quality and size controls, then download them individually or as a ZIP."
            features={[
                'Compress JPG/PNG/WebP',
                'Adjustable quality, maximum side length and output format',
                'Optional target file size',
                'Before and after comparison',
                'Batch processing',
                'Images processed in the browser',
            ]}
            tool={<ImageCompressorClient />}
        >
            <ToolGuide
                title="How does the Image Compressor shrink files?"
                summary="Image Compressor re-encodes JPG, PNG or WebP images in your browser at your chosen quality, maximum side length and output format (JPEG, WebP, or AVIF where your browser supports it), singly or as a ZIP."
                questions={[
                    {
                        question: 'Will compression lower the image quality?',
                        answer: 'It can. Quality runs 10 to 100 percent, default 80. JPG and WebP are lossy, PNG colors may be reduced, and sides over the maximum (default 1920 px) are scaled down.',
                    },
                    {
                        question: 'How does the target size work?',
                        answer: 'Open Advanced and enter a size in KB. For each file the tool looks for the highest quality that fits. When the quality would turn blocky, it scales the picture down instead and tells you the new size. If nothing fits, it keeps the smallest result and shows the size it reached. It does not apply to PNG output, which is lossless.',
                    },
                    {
                        question: 'Why does a file say Already optimal?',
                        answer: 'The re-encoded version was not smaller and you kept the same format, so you download your original, with dimensions and quality unchanged even if you set a smaller maximum size.',
                    },
                ]}
            />
            <GuideSection title="Have an exact limit to meet?">
                <p>These pages start with the size already set and show what fits in it.</p>
                <SizeLinks tool="image-compressor" />
            </GuideSection>
        </ToolPage>
    );
}
