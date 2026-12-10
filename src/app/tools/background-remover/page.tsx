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
                'Manual erase and restore editing',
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
                        answer: 'Standard (RMBG-1.4) is the smaller download and works without a graphics processor. High detail (BiRefNet lite) handles hair and edges better but needs 16-bit WebGPU. The Download button shows the size for your device.',
                    },
                    {
                        question: 'Which model is used, and under what license?',
                        answer: 'Standard uses BRIA RMBG-1.4 (license bria-rmbg-1.4), which BRIA releases for non-commercial use; commercial use needs an agreement with BRIA. High detail uses BiRefNet lite (MIT).',
                    },
                ]}
            />
        </ToolPage>
    );
}
