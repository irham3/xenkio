import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ToolGuide } from '@/components/tools/tool-guide';
import { WifiQrCodeClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'wifi-qr-code';

export const metadata: Metadata = {
    title: 'WiFi QR Code Generator',
    description: 'Create QR codes to share WiFi access without typing passwords. Supports WPA, WPA2, WPA3, WEP, and open networks. Free and secure.',
    keywords: ['wifi qr code', 'wifi qr generator', 'share wifi', 'wifi password qr', 'qr code wifi', 'wifi sharing'],
};

export default function WifiQrCodePage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "WiFi QR Code Generator",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Share WiFi via QR code",
            "Supports WPA/WPA2/WPA3, WEP, and open networks",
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
                <WifiQrCodeClient />
            </div>
            <ToolGuide
                title="What does the WiFi QR Code Generator do?"
                summary="WiFi QR Code Generator turns a network name, security type (WPA/WPA2/WPA3, WEP or open) and password into a scannable join code, downloadable as PNG or SVG."
                questions={[
                    {
                        question: "Is my WiFi password sent anywhere?",
                        answer: "No. The code is built in your browser, and details are not uploaded or saved. Anyone who scans or decodes the image can read the password.",
                    },
                    {
                        question: "Which error correction level should I choose?",
                        answer: "Low (7%), Medium (15%, default), Quartile (25%) or High (30%). Higher levels tolerate more damage but make a denser pattern.",
                    },
                ]}
            />
        </>
    );
}
