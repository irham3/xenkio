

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
                summary="Image Converter reads JPG, PNG, WebP, GIF, BMP, ICO, SVG, TIFF, AVIF and HEIC images and writes them as JPG, PNG, WebP, AVIF, BMP, ICO, SVG, GIF or TIFF. Conversion runs in your browser. One image downloads directly, while several are packed into a ZIP file."
                steps={[
                    'Add one or more images by clicking or dragging them in.',
                    'Choose a Target Format in Conversion Settings.',
                    'Adjust Quality, or Detail Level for SVG, when the slider appears.',
                    'Press Convert Images to download the result.',
                ]}
                questions={[
                    {
                        question: 'Can I convert HEIC photos to JPG?',
                        answer: 'Yes. HEIC and HEIF files are decoded in the browser, then saved in whichever target you pick, including JPG. HEIC is an input format only. If a file holds more than one image, the first is converted, and TIFF input likewise uses the first page.',
                    },
                    {
                        question: 'What happens to transparency and animation?',
                        answer: 'JPG, BMP and GIF output fills transparent areas with white. ICO output is scaled to fit within 256 by 256 pixels. Animated sources become a single still frame, and a GIF created here contains one frame.',
                    },
                    {
                        question: 'Is the SVG output a true vector drawing?',
                        answer: 'It is traced from pixels into colored paths, so it suits logos and flat artwork better than photographs. The Detail Level slider controls how many colors the trace uses, and more colors usually mean a larger file. AVIF output works only in browsers that can encode it.',
                    },
                ]}
            />
        </>
    );
}
