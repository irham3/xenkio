
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { SteganographyClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'Image Steganography - Hide Text in Images Secretly',
    description: 'Hide text inside an image with LSB steganography and read it back from the PNG. Runs in your browser. The message is hidden, not encrypted.',
    keywords: ['image steganography', 'hide text in image', 'lsb steganography', 'secret message image', 'image encoder decoder'],
};

export default function SteganographyPage() {
    const tool = TOOLS.find(t => t.slug === 'image-steganography');

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Image Steganography",
        "applicationCategory": "SecurityApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Hide text in PNG, JPG or WebP images up to 5 MB",
            "lsb algorithm (Least Significant Bit)",
            "Client-side processing",
            "Lossless PNG output"
        ]
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                <SteganographyClient />
            </div>
            <ToolGuide
                title="How does Image Steganography hide a message?"
                summary="Image Steganography takes a PNG, JPG or WebP picture and a text message, writes the message into the lowest bit of the red, green and blue values, and gives you a new PNG that looks nearly identical. The same tool reads the hidden text back, all inside your browser."
                steps={[
                    'Select Hide Message and add an image of up to 5 MB.',
                    'Type the message and watch the byte counter against the image capacity.',
                    'Press Hide Message in Image and download the PNG.',
                    'To read it, select Reveal Message, add that PNG and press Reveal Hidden Message.',
                ]}
                questions={[
                    {
                        question: 'How much text fits in an image?',
                        answer: 'Each fully opaque pixel carries 3 bits, and 12 bytes are reserved for a signature and message length. Capacity in bytes is roughly opaque pixels times 3, divided by 8, minus 12. Transparent pixels are skipped, and non-Latin characters take more than one byte each.',
                    },
                    {
                        question: 'Is the hidden message encrypted?',
                        answer: 'No. It is only concealed. Anyone who knows the method can extract it, so encrypt sensitive text separately before hiding it. Treat this as a way to embed information discreetly, not as protection for passwords or private records.',
                    },
                    {
                        question: 'Why can the message no longer be revealed?',
                        answer: 'The data lives in exact pixel values. Resizing, cropping, converting to JPG, or sending the picture through an app that recompresses images changes those values and destroys the message. Share the downloaded PNG as an unmodified file.',
                    },
                ]}
            />
        </>
    );
}
