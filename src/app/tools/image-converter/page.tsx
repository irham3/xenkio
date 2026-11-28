

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { ImageConverterClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'image-converter';

export const metadata: Metadata = {
    title: 'Image Converter',
    description: 'Free online image converter. Convert images between JPG, PNG, WebP, and BMP formats. Batch processing and client-side privacy.',
};

export default function ImageConverterPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Image Converter",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Convert JPG/PNG/WebP/BMP/ICO",
            "Batch processing",
            "Custom quality settings",
            "Secure client-side conversion"
        ]
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
                {/* Feature UI (Client Component) */}
                <ImageConverterClient />
            </div>
            <ToolGuide
                title="Which formats does the Image Converter support?"
                summary="Image Converter reads JPG, PNG, WebP, GIF, BMP, ICO, SVG, TIFF, AVIF and HEIC images and writes JPG, PNG, WebP, AVIF, BMP, ICO, SVG, GIF or TIFF in your browser."
                questions={[
                    {
                        question: 'What happens to transparency and animation?',
                        answer: 'JPG, BMP and GIF fill transparency with white. ICO fits within 256 by 256 pixels. Animations become one still frame; HEIC and TIFF use the first image or page.',
                    },
                    {
                        question: 'Is the SVG output a true vector drawing?',
                        answer: 'It is traced into colored paths, best for logos and flat art. More colors usually mean larger files. AVIF output works only in browsers that can encode it.',
                    },
                ]}
            />
        </>
    );
}
