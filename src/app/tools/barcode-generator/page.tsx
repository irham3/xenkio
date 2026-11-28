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
                summary="Barcode Generator turns a typed value into a barcode in one of 18 formats, including CODE128, EAN13, EAN8, UPC, CODE39, CODE93, ITF14, MSI, Codabar and Pharmacode. It checks the value against the chosen format, shows a live preview, and saves the result as an SVG or PNG file."
                steps={[
                    'Type the data in the Value field.',
                    'Pick a Format and decide whether to tick Show Text (Value).',
                    'Adjust width, height, margin, colors and text style under Customization.',
                    'Press Download SVG or Download PNG.',
                ]}
                questions={[
                    {
                        question: 'Do I need to type the check digit?',
                        answer: 'No. For EAN-13, EAN-8, UPC-A and ITF-14 you can enter the data digits alone and the check digit is added. If you type the full number, the tool verifies the last digit with the GS1 mod 10 rule and tells you the expected value.',
                    },
                    {
                        question: 'Why does the preview say Invalid Data?',
                        answer: 'Each format accepts different input. Numeric formats take digits only, ITF and CODE128C need an even number of digits, CODE39 and CODE93 allow letters, digits and a few symbols, and Pharmacode takes a whole number from 3 to 131070.',
                    },
                    {
                        question: 'Does generating a barcode register the number?',
                        answer: 'No. The tool only draws the bars for the value you type. Product numbers such as EAN or UPC codes used in retail are normally licensed through GS1, which is a separate step.',
                    },
                ]}
            />
        </>
    );
}
