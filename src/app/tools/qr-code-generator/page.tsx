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
                title="What can the QR Code Generator make?"
                summary="QR Code Generator turns a link or text into a styled QR code in your browser, stored directly with no redirect, for PNG or SVG download."
                questions={[
                    {
                        question: "How much text fits in one code?",
                        answer: "2,953 bytes at Low error correction, 2,331 at Medium (default), 1,663 at Quartile and 1,273 at High. Characters outside basic Latin take more than one byte.",
                    },
                    {
                        question: "Will a code with a logo scan?",
                        answer: "A PNG, JPG or SVG logo up to 2 MB switches error correction to High (about 30% damage tolerance). Test the exported file with a phone before printing.",
                    },
                ]}
            />
        </>
    );
}
