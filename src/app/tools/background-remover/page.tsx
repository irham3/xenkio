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
                summary="AI Background Remover takes JPG, PNG or WebP images up to 10 MB each, finds the subject with a segmentation model that runs on your device, and gives you a PNG with a transparent background. You can touch up the cut-out by hand or place it on a color, gradient or photo before downloading."
                steps={[
                    'Choose the Standard or High detail model.',
                    'Drop images in, or press Select Image; processing starts on its own.',
                    'Press Edit to Erase or Restore areas, or to set a new Background, then press Done.',
                    'Press Download to save the PNG.',
                ]}
                questions={[
                    {
                        question: 'Are my photos uploaded?',
                        answer: 'No. The model runs in your browser, so your images are processed on your device. The model files are downloaded from Hugging Face the first time, and the sample background photos in the editor are loaded from Unsplash.',
                    },
                    {
                        question: 'What is the difference between Standard and High detail?',
                        answer: 'Standard uses RMBG-1.4, a download of roughly 44 to 88 MB that works with or without a graphics processor. High detail uses BiRefNet lite, about 123 MB, for finer hair and edges. It requires a browser with 16-bit WebGPU support.',
                    },
                    {
                        question: 'Why does the first image take longer?',
                        answer: 'The first run has to download the selected model before it can process anything, and a progress percentage is shown while it loads. The browser then caches the files, so later runs skip that download.',
                    },
                ]}
            />
        </>
    );
}
