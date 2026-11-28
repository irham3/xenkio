import { Metadata } from 'next';
import { BackgroundRemoverClient } from './client';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'background-remover';

export const metadata: Metadata = {
    title: 'AI Background Remover',
    description: 'Remove image backgrounds with an AI model that runs on your device. JPG, PNG and WebP up to 10 MB, transparent PNG output, no signup.',
};

export default function BackgroundRemoverPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "AI Background Remover",
        "applicationCategory": "MultimediaApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Remove image backgrounds with an AI model that runs on your device. Free background remover for JPG, PNG and WebP images.",
        "featureList": [
            "Standard and high detail AI models",
            "Manual erase and restore editing",
            "Support for JPG, PNG, WebP",
            "Images processed on your device",
            "Download as transparent PNG"
        ]
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
                <BackgroundRemoverClient />
            </div>
            <ToolGuide
                title="How does the AI Background Remover work?"
                summary="AI Background Remover takes JPG, PNG or WebP images up to 10 MB each, finds the subject with a model on your device and gives you a transparent PNG."
                questions={[
                    {
                        question: 'Are my photos uploaded?',
                        answer: "No, images are processed on your device. Model files download from Hugging Face the first time, and the editor's sample background photos load from Unsplash.",
                    },
                    {
                        question: 'How do Standard and High detail differ?',
                        answer: 'Standard (RMBG-1.4) downloads about 44 to 88 MB and works without a graphics processor. High detail (BiRefNet lite, about 123 MB) handles hair and edges better but needs 16-bit WebGPU.',
                    },
                ]}
            />
        </>
    );
}
