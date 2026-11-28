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
                summary="WiFi QR Code Generator turns a network name, security type and password into a QR code that phones can scan to join the network. It supports WPA/WPA2/WPA3, WEP, open and hidden networks, lets you change colors and error correction, and downloads the code as PNG or SVG."
                steps={[
                    "Enter the Network Name (SSID).",
                    "Choose the Security Type, add the password and tick Hidden Network if needed.",
                    "Adjust the colors and error correction level.",
                    "Download PNG or SVG and test it with a phone.",
                ]}
                questions={[
                    {
                        question: "Is my WiFi password sent anywhere?",
                        answer: "No. The code is built in your browser and the details are not uploaded or saved by the page. The password is readable by anyone who scans or decodes the QR image, so share printed copies only with people allowed on the network.",
                    },
                    {
                        question: "What text is stored inside the QR code?",
                        answer: "It uses the common WIFI: format, for example WIFI:T:WPA;S:HomeNet;P:secret;; with H:true added for hidden networks. Backslashes, semicolons, commas, colons and double quotes in the name or password are escaped automatically.",
                    },
                    {
                        question: "Which error correction level should I choose?",
                        answer: "The options are Low (7%), Medium (15%), Quartile (25%) and High (30%), with Medium selected by default. Higher levels tolerate more damage but make a denser pattern. PNG downloads are 2048 pixels wide, enough for printed signs.",
                    },
                ]}
            />
        </>
    );
}
