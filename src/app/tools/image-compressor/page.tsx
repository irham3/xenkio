import { ImageCompressorClient } from './client';
import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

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
                'Adjustable quality and maximum side length',
                'Batch processing',
                'Images processed in the browser',
            ]}
            tool={<ImageCompressorClient />}
        >
            <ToolGuide
                title="How does the Image Compressor shrink files?"
                summary="Image Compressor re-encodes JPG, PNG or WebP images in your browser at your chosen quality and maximum side length, returning files in the same format, singly or as a ZIP."
                questions={[
                    {
                        question: 'Will compression lower the image quality?',
                        answer: 'It can. Quality runs 10 to 100 percent, default 80. JPG and WebP are lossy, PNG colors may be reduced, and sides over the maximum (default 1920 px) are scaled down.',
                    },
                    {
                        question: 'Why does a file say Already optimal?',
                        answer: 'The re-encoded version was not smaller, so you download your original, with dimensions and quality unchanged even if you set a smaller maximum size.',
                    },
                ]}
            />
        </ToolPage>
    );
}
