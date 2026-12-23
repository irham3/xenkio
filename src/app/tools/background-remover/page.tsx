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
                'Erase or restore with a brush, by object or by colour',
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
                        answer: "No, images are processed on your device. Model files come from Hugging Face when you press Download, and the editor's sample background photos load from Unsplash.",
                    },
                    {
                        question: 'How do Standard and High detail differ?',
                        answer: 'Standard (ormbg) is the smaller download and works without a graphics processor. It is strongest on people; thin parts of objects can be missed. High detail (BiRefNet lite) handles hair, edges and fine shapes better but needs 16-bit WebGPU. The Download button shows the size for your device.',
                    },
                    {
                        question: 'What if it removes too much, or leaves something behind?',
                        answer: 'Press Edit. Choose Restore to bring a part back or Erase to take one away, then paint over it, click the whole object, or click a colour. In Restore the original photo shows faintly behind the result, so you can see what is missing. Selecting by object needs a small extra model.',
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
