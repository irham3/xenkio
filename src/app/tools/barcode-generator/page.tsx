import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { BarcodeGeneratorClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'Free Barcode Generator',
    description: 'Generate customizable barcodes in various formats including CODE128, EAN13, and UPC. Download as PNG or SVG instantly.',
    keywords: ['barcode generator', 'free barcode maker', 'online barcode', 'code128 generator', 'ean13 generator', 'upc generator'],
};

export default function BarcodeGeneratorPage() {
    const tool = TOOLS.find(t => t.href === '/tools/barcode-generator');

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Barcode Generator",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Support for EAN, UPC, Code128 and more",
            "Customizable width, height and colors",
            "PNG and SVG download",
            "Real-time preview"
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
                <BarcodeGeneratorClient />
            </div>
            <ToolGuide
                title="What barcodes can the Barcode Generator make?"
                summary="Barcode Generator turns a typed value into a barcode in one of 18 formats, including CODE128, EAN13, UPC, CODE39 and ITF14, checks it and saves SVG or PNG."
                questions={[
                    {
                        question: 'Do I need to type the check digit?',
                        answer: 'Not for EAN-13, EAN-8, UPC-A or ITF-14, where it is added to the data digits. A full number has its last digit verified with GS1 mod 10.',
                    },
                    {
                        question: 'Does generating a barcode register the number?',
                        answer: 'No. The tool only draws bars. Retail product numbers such as EAN or UPC codes are normally licensed through GS1 separately.',
                    },
                ]}
            />
        </>
    );
}
