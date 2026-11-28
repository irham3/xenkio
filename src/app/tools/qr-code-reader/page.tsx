
import { Metadata } from 'next';
import QrReaderClient from './client';



export const metadata: Metadata = {
    title: 'Free QR Code Reader Online',
    description: 'Instantly scan and decode QR codes from your camera or uploaded images. Secure, fast, and works in your browser without any data leaving your device.',
    keywords: ['qr code reader', 'scan qr code online', 'qr code scanner', 'online qr scanner', 'read qr code from image', 'camera qr scanner'],
    openGraph: {
        title: 'Online QR Code Reader | Secure & Fast',
        description: 'Scan QR codes instantly. No download needed. Private and secure processing in-browser.',
        type: 'website',
      images: [
        {
          url: '/og-image.jpg',
          width: 1200,
          height: 630,
          alt: 'Xenkio | Free Browser-Based Tools',
          type: 'image/jpeg',
        },
      ],

    },
};

export default function QrReaderPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "QR Code Reader Online",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Scan and decode QR codes instantly using your camera or by uploading images. Free online utility tool.",
        "featureList": [
            "Camera QR code scanning",
            "Upload QR image for decoding",
            "URL detection and navigation",
            "Local browser-based processing"
        ]
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <QrReaderClient />
            </section>

            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8">
                    <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-gray-600">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Before you open a link</h2>
                        <p>A QR code can point to any address, including a phishing page.</p>
                        <p>Read the decoded link and check the domain before you open it.</p>
                        <p>Camera scanning needs an HTTPS connection and camera permission in your browser.</p>
                    </div>
                </div>
            </section>
        </div>
    );
}

