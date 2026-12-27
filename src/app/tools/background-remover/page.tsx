import { Metadata } from 'next';
import { BackgroundRemover } from '@/features/background-remover/components/background-remover';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'AI Background Remover',
    description:
        'Remove image backgrounds with an AI model that runs on your device. JPG, PNG and WebP, transparent PNG output, no signup.',
};

export default function BackgroundRemoverPage() {
    return (
        <ToolPage
            slug="background-remover"
            name="AI Background Remover"
            category="MultimediaApplication"
            description="Remove image backgrounds with an AI model that runs on your device. Free background remover for JPG, PNG and WebP images."
            features={[
                'Standard and high detail AI models',
                'Removes background colour left around the edges',
                'Finds missing parts and leftovers, and fixes them in one click',
                'Erase or restore by part, by object or with a brush that stops at edges',
                'Support for JPG, PNG, WebP',
                'Images processed on your device',
                'Download as transparent PNG',
            ]}
            tool={<BackgroundRemover />}
        >
            <ToolGuide
                title="How does the AI Background Remover work?"
                summary="AI Background Remover takes JPG, PNG or WebP images of any size (photos over 4096 px on the long side are processed at reduced size), finds the subject with a model on your device and gives you a transparent PNG."
                questions={[
                    {
                        question: 'Are my photos uploaded?',
                        answer: 'No, images are processed on your device. Only the model files come from the internet, from Hugging Face, when you press Download.',
                    },
                    {
                        question: 'How do Standard and High detail differ?',
                        answer: 'Standard (ormbg) is the smaller download and works without a graphics processor. It is strongest on people; thin parts of objects can be missed. High detail (BiRefNet lite) finds whole animals and objects, hair and fine shapes better, but needs 16-bit WebGPU. Choose the other model at any time and your pictures are done again with it; both results are kept, so you can change back. The Download button shows the size for your device.',
                    },
                    {
                        question: 'What if it removes too much, or leaves something behind?',
                        answer: 'Press Edit. The editor marks parts that look missing and leftovers of the background, and one button fixes each kind. You can also click a part to bring it back or remove it, or paint with a brush that stops at edges. Selecting a whole object needs a small extra model.',
                    },
                    {
                        question: 'Can I keep only the lines of a drawing?',
                        answer: 'Yes. A drawing keeps its own colours by default, white and grey included. To clear them, press Edit and choose Keep only the lines, or click a single part to remove just that colour.',
                    },
                    {
                        question: 'Which models are used, and under what licenses?',
                        answer: 'Standard uses ormbg by schirrmacher (Apache-2.0). High detail uses BiRefNet lite by ZhengPeng7 (MIT). Selecting by object uses SlimSAM (Apache-2.0).',
                    },
                ]}
            />
        </ToolPage>
    );
}
