import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { QrGeneratorClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'qr-code-generator';

export const metadata: Metadata = {
    title: 'QR Code Generator - Create Custom QR Codes for Free',
    description: 'Create custom QR codes with logos, colors, and multiple export formats including PNG, and SVG. 100% free and secure.',
};

export default function QrGeneratorPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "QR Code Generator",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Custom colors and logos",
            "High resolution download",
            "Multiple formats (PNG, SVG)",
            "Free to use"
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
                <QrGeneratorClient />
            </div>
            <ToolGuide
                title={'What can the QR Code Generator make?'}
                summary={'QR Code Generator turns a link or any text into a QR code that you can style with colours, gradients, dot and corner shapes, a frame and a logo, then download as PNG or SVG. The code is generated in your browser and stores your content directly.'}
                steps={[
                    'Type your link or text into the Content field.',
                    'Adjust the Design, Frame and Options tabs.',
                    'Optionally add a PNG, JPG or SVG logo up to 2 MB.',
                    'Check the Safe to Scan badge, then download PNG or SVG.',
                ]}
                questions={[
                    {
                        question: 'How much text fits in one QR code?',
                        answer: 'It depends on the error correction level: 2,953 bytes at Low, 2,331 at Medium, 1,663 at Quartile and 1,273 at High. Medium is the default. Characters outside basic Latin take more than one byte, so they reduce how much fits.',
                    },
                    {
                        question: 'Will a QR code with a logo still scan?',
                        answer: 'Adding a logo switches error correction to High, which tolerates about 30% damage. The preview then tries to decode the styled code and shows Safe to Scan or Unscannable. Test the exported file with a real phone before printing it.',
                    },
                    {
                        question: 'Do these QR codes expire?',
                        answer: 'The text or URL is encoded directly into the pattern, with no redirect service in between, so the code itself does not expire and scans are not tracked by this tool. If it holds a link, it works only while that address stays online.',
                    },
                ]}
            />
        </>
    );
}
