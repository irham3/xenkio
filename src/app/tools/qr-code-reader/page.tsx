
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

            {/* Feature Highlights */}
            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8">
                    <div className="grid gap-8 md:grid-cols-3">
                        <div className="space-y-2 border-t border-dashed border-gray-300 pt-4">
                            <h2 className="text-base font-semibold text-ink">Mobile Ready</h2>
                            <p className="text-sm leading-relaxed text-gray-600">
                                Optimized for mobile browsers. Scan on the go using your smartphone&apos;s rear camera instantly.
                            </p>
                        </div>
                        <div className="space-y-2 border-t border-dashed border-gray-300 pt-4">
                            <h2 className="text-base font-semibold text-ink">Privacy Secured</h2>
                            <p className="text-sm leading-relaxed text-gray-600">
                                All processing happens locally. Your camera feed and images never reach our servers.
                            </p>
                        </div>
                        <div className="space-y-2 border-t border-dashed border-gray-300 pt-4">
                            <h2 className="text-base font-semibold text-ink">Instant Results</h2>
                            <p className="text-sm leading-relaxed text-gray-600">
                                Fast decoding engine powered by jsQR. Get your data simplified and formatted in milliseconds.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* SEO Content Section */}
            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8">
                    <div className="space-y-8">
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">
                                How to Scan a QR Code
                            </h2>
                            <p className="text-gray-600 leading-relaxed max-w-2xl">
                                Scanning is easy and doesn&apos;t require any app installation. Follow these simple steps
                                to decode your information.
                            </p>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="panel space-y-3 p-5">
                                <div className="w-10 h-10 rounded-full bg-ink text-white flex items-center justify-center text-sm font-semibold">1</div>
                                <h3 className="text-base font-semibold text-ink">Choose your mode</h3>
                                <p className="text-sm leading-relaxed text-gray-600">
                                    Click on &quot;Scan with Camera&quot; for live scanning using your device camera, or
                                    &quot;Upload Image&quot; if you have a QR code saved as a file or screenshot.
                                </p>
                            </div>
                            <div className="panel space-y-3 p-5">
                                <div className="w-10 h-10 rounded-full bg-ink text-white flex items-center justify-center text-sm font-semibold">2</div>
                                <h3 className="text-base font-semibold text-ink">Scan & Decode</h3>
                                <p className="text-sm leading-relaxed text-gray-600">
                                    Position the code in the camera frame or select your image file. Our engine will
                                    automatically detect and decode the content.
                                </p>
                            </div>
                            <div className="panel space-y-3 p-5">
                                <div className="w-10 h-10 rounded-full bg-ink text-white flex items-center justify-center text-sm font-semibold">3</div>
                                <h3 className="text-base font-semibold text-ink">Copy or Open</h3>
                                <p className="text-sm leading-relaxed text-gray-600">
                                    Review the decoded text. If it&apos;s a URL, you can open it directly in a new tab.
                                    Otherwise, you can copy the data to your clipboard.
                                </p>
                            </div>
                            <div className="panel space-y-3 p-5">
                                <div className="w-10 h-10 rounded-full bg-ink text-white flex items-center justify-center text-sm font-semibold">4</div>
                                <h3 className="text-base font-semibold text-ink">Safe & Private</h3>
                                <p className="text-sm leading-relaxed text-gray-600">
                                    Refresh the page or click &quot;Scan Another&quot; to clear the current result and start
                                    a new scan. Your data remains only in your session.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

