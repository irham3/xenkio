import { Metadata } from 'next';
import { SketchToImage } from '@/features/sketch-to-image/components/sketch-to-image';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Draw a rough sketch, say what it is, and an AI model in your browser turns it into a photo, painting or cartoon. Runs offline on your device. No upload.';

export const metadata: Metadata = {
    title: 'AI Sketch to Image: Turn Drawings into Pictures',
    description: DESCRIPTION,
    keywords: [
        'sketch to image',
        'drawing to picture',
        'ai sketch to image',
        'doodle to art',
        'turn sketch into photo',
        'sketch to painting',
        'gambar sketsa jadi foto',
        'ubah coretan jadi gambar',
    ],
};

export default function SketchToImagePage() {
    return (
        <ToolPage
            slug="sketch-to-image"
            name="AI Sketch to Image"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Drawing paper with pen, paint bucket and eraser, twelve colours plus any colour, undo and three paper shapes',
                'Or start from a picture: a scanned drawing, a photo or a collage',
                'Six styles: photo, watercolour, oil painting, cartoon, 3D and pencil',
                'Choose how closely the picture keeps to the drawing: close, balanced or free',
                'Stable Diffusion 1.5 Inpainting, a 2.2 GB download for WebGPU, shared in part with AI Extend Photo',
                'Keeps your last four pictures to pick from, with a before and after view',
                'Save PNG, JPEG or WebP',
                'Drawings and pictures never leave your device',
            ]}
            tool={<SketchToImage />}
        >
            <ToolGuide
                title="How does AI Sketch to Image work?"
                summary="AI Sketch to Image turns a quick drawing into a finished picture. You draw on the paper or open a picture, write a few words about what it shows, and pick a style. The model, Stable Diffusion 1.5 Inpainting running in your browser on the graphics card, starts from your drawing with noise added and cleans that noise away step by step, guided by your words, so the result keeps your layout and colours but gains real texture, light and detail. Nothing is uploaded."
                questions={[
                    {
                        question: 'How do I get a good picture?',
                        answer: 'Colour in large areas rather than drawing thin outlines only: a blue sky, a green field and a brown fox shape tell the model far more than a black line drawing on white. From lines alone it often keeps a plain grey background or invents its own layout, because this model follows colour, not lines. Then describe the subject and the place in a few English words, such as “a red fox on a grassy hill at sunset”. If the picture strays from your drawing, choose Close; if it copies your rough strokes too literally, choose Free. Each run draws a different version, so make a few and pick the best.',
                    },
                    {
                        question: 'What do Close, Balanced and Free change?',
                        answer: 'They set how much noise is added to your drawing before the model starts. Close adds the least, so shapes and colours stay where you put them. Balanced keeps the layout and adds detail. Free adds the most, so the drawing becomes a loose guide and the model invents more.',
                    },
                    {
                        question: 'What does it need to run?',
                        answer: 'A browser with WebGPU, such as a recent Chrome or Edge, and a graphics card with about 3 GB of memory free. The first time it downloads 2.2 GB, saved for offline use; 2 GB of that is the same model as the Best option of AI Extend Photo, so if you already have it only the 250 MB text encoder is added. A picture takes about a minute and a half on a laptop graphics card: the model draws it at 512 pixels, the size it was trained at, then redraws it lightly at 704 pixels so small parts such as eyes come out sharp and matching. Pictures come out at 704 pixels on the long side; the Image Upscaler can enlarge them.',
                    },
                    {
                        question: 'Can I use the pictures, and what are the rules?',
                        answer: 'The model comes under the CreativeML OpenRAIL-M licence, which allows personal and commercial use of what you make, within its use restrictions: do not use it to break the law, harm children, harass or defame people, create misleading content meant to hurt someone, or impersonate real people. Start only from pictures you have the right to use, and say a picture was AI-made where that matters, for example in news or listings.',
                    },
                    {
                        question: 'Which licences does it use?',
                        answer: 'Stable Diffusion 1.5 Inpainting (Runway and Stability AI) is CreativeML OpenRAIL-M; the 16-bit ONNX export by jdp8 is downloaded from Hugging Face by your browser. Its CLIP ViT-L/14 text encoder is by OpenAI under the MIT licence. Both are listed on the credits page.',
                    },
                ]}
            />
        </ToolPage>
    );
}
