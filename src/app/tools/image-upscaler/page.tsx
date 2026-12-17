import { Metadata } from 'next';
import { ImageUpscaler } from '@/features/image-upscaler/components/image-upscaler';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Enlarge photos, drawings and screenshots 2× or 4× with an AI model that runs on your device. Compare before and after, then save PNG, WebP or JPEG.';

export const metadata: Metadata = {
    title: 'AI Image Upscaler: Enlarge Photos 2× or 4×',
    description: DESCRIPTION,
    keywords: [
        'image upscaler',
        'ai upscaler',
        'upscale image',
        'enlarge photo',
        'increase image resolution',
        'super resolution',
        'real-esrgan',
        'anime upscaler',
        'perbesar foto',
        'perjelas gambar',
    ],
};

export default function ImageUpscalerPage() {
    return (
        <ToolPage
            slug="image-upscaler"
            name="AI Image Upscaler"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Upscale 2×, 4× or to a set width',
                'Three models: Photo, Anime and line art, Faithful',
                'Noise cleanup for grainy and JPEG-damaged photos',
                'Before and after slider with a 100% view',
                'Large photos run in blended tiles, so 12 MP images fit in memory',
                'WebGPU with a processor fallback; works offline once its model is downloaded',
                'Batch upscaling with Download all (ZIP)',
                'Images never leave your device',
            ]}
            tool={<ImageUpscaler />}
        >
            <ToolGuide
                title="How does the AI Image Upscaler work?"
                summary="The AI Image Upscaler enlarges PNG, JPEG, WebP and AVIF images 2× or 4×, or to a width you set, with a super-resolution model that runs in your browser on the graphics card (WebGPU) or the processor. Big photos are split into overlapping tiles that are blended back together, so there are no seams and a 12 MP photo fits in memory. Nothing is uploaded."
                questions={[
                    {
                        question: 'Which model should I pick?',
                        answer: 'Photo (Real-ESRGAN general) is quick and cleans noise and JPEG blocks; it is the default. Anime and line art (Real-ESRGAN anime 6B) keeps drawn edges crisp, but it can misshape small text. Faithful (RealPLKSR) stays closest to the original, keeps faces natural and small text readable, so use it for screenshots; it is slower and does not remove noise.',
                    },
                    {
                        question: 'Is it better than resizing in an image editor?',
                        answer: 'On six test pictures shrunk to a quarter and enlarged back, the Photo model cut the perceptual difference from the original (LPIPS) from 0.40 for bicubic resizing to 0.22, and Faithful raised PSNR from 25.1 to 26.3 dB. A model cannot recover text that is too small to read; it makes edges and textures cleaner.',
                    },
                    {
                        question: 'How large can the result be?',
                        answer: 'There is no set limit. The result has to fit in your browser memory and in one canvas, which on a desktop browser is usually well over 100 megapixels. If it does not fit, the tool says so before it starts, and Fit to width gives you a smaller result. You download the model with a button; after that the tool also works offline.',
                    },
                    {
                        question: 'Which licences do the models use?',
                        answer: 'Real-ESRGAN models are BSD-3-Clause (Xintao Wang); RealPLKSR is MIT (Dongheon Lee). The Real-ESRGAN files were converted to ONNX for this site; the conversion script is in the Xenkio repository.',
                    },
                ]}
            />
        </ToolPage>
    );
}
