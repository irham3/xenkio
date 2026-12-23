import { Metadata } from 'next';
import { ObjectEraser } from '@/features/object-eraser/components/object-eraser';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Remove people, objects and blemishes from photos: paint over them and an AI model on your device fills the gap. No upload, full resolution.';

export const metadata: Metadata = {
    title: 'AI Object Eraser: Remove Objects From Photos',
    description: DESCRIPTION,
    keywords: [
        'object eraser',
        'remove object from photo',
        'remove person from photo',
        'ai eraser',
        'magic eraser',
        'inpainting online',
        'photo cleanup',
        'hapus objek di foto',
        'hapus orang di foto',
    ],
};

export default function ObjectEraserPage() {
    return (
        <ToolPage
            slug="object-eraser"
            name="AI Object Eraser"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Mark what to remove with a brush, rectangle or lasso, and subtract from the selection',
                'Starts with MI-GAN, a small and fast model; LaMa rebuilds more detail when you need it',
                'Only the area around the paint is processed; the rest of the picture is not changed',
                'Full resolution at any size your browser can hold, with soft edges where new pixels meet old',
                'Undo, redo, pinch or scroll zoom, and a before and after slider',
                'Save PNG, JPEG or WebP',
                'Images never leave your device',
            ]}
            tool={<ObjectEraser />}
        >
            <ToolGuide
                title="How does the AI Object Eraser work?"
                summary="The AI Object Eraser removes a person, an object or a blemish from a photo. You paint over it, and an inpainting model running in your browser draws what should be behind it. It works on the part of the picture around your paint and blends the result back at full resolution, so everything else stays exactly as it was. Nothing is uploaded. Use it on pictures you own or have permission to edit."
                questions={[
                    {
                        question: 'Which model should I use?',
                        answer: 'Start with Quick (MI-GAN): about 36 MB to download once, and an area is usually done in a second or two. If the filled part looks soft or a pattern breaks, press Redo it with Best. Best (LaMa) is about 93 MB more and takes longer, but it rebuilds textures, edges and repeating patterns better. Each model is downloaded with a button and works offline afterwards.',
                    },
                    {
                        question: 'How do I get a clean result?',
                        answer: 'Mark the whole object with a little margin (brush, rectangle or lasso; Subtract trims the selection), including its shadow or reflection. If something is left over, paint over just that part and erase again. Very large areas come out softer, because the model draws them at a lower resolution.',
                    },
                    {
                        question: 'May I remove a watermark?',
                        answer: 'Only from pictures you have the right to edit, such as your own photos or your own watermark. Removing a watermark or credit from someone else’s picture can break copyright law.',
                    },
                    {
                        question: 'Which licences do the models use?',
                        answer: 'LaMa is Apache-2.0 (Samsung AI), in the ONNX file published by OpenCV. MI-GAN is MIT (Picsart AI Research); its weights were stored at half precision for this site.',
                    },
                ]}
            />
        </ToolPage>
    );
}
