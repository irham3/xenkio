
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import ImageResizerClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'image-resizer';

export const metadata: Metadata = {
    title: 'Image Resizer - Resize and Crop Images Online',
    description: 'Free online image resizer. Resize images by pixel or percentage, maintain aspect ratio, and crop photos for social media.',
};

export default function ImageResizerPage() {
    const tool = TOOLS.find(t => t.slug === slug || t.href === `/tools/${slug}`);

    // If not found by slug, fallback check logic or just ensure tools.ts is correct.
    // In our case, tools.ts has href '/tools/image-resizer' for id 14, but no slug field explicitly set.
    // Let's rely on finding by href if slug is missing.

    const targetTool = tool || TOOLS.find(t => t.href === `/tools/${slug}`);

    if (!targetTool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Image Resizer",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": targetTool.description,
        "featureList": [
            "Resize by pixels or percentage",
            "Crop images",
            "Maintain aspect ratio",
            "Download optimized images"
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
                <ImageResizerClient />
            </div>
            <ToolGuide
                title="What does the Image Resizer change?"
                summary="Image Resizer takes one JPG, PNG or WebP image, optionally crops it, resizes it by pixels or by 1 to 200 percent, and exports PNG, JPEG or WEBP from your browser."
                questions={[
                    {
                        question: 'What is the largest size I can export?',
                        answer: 'Each side is limited to 16,384 pixels, and very large canvases may still fail on low-memory devices. Enlarging adds no detail, so upscaled results look softer.',
                    },
                    {
                        question: 'Can I control the file size?',
                        answer: 'JPEG and WEBP have a Quality slider, 90 percent by default; PNG has none. JPEG cannot store transparency, so transparent pixels are filled with white.',
                    },
                ]}
            />
        </>
    );
}
