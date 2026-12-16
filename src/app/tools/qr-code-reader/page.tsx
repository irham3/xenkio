import { Metadata } from 'next';
import QrReaderClient from './client';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Free QR Code Reader Online',
    description:
        'Instantly scan and decode QR codes from your camera or uploaded images. It works in your browser, so your images and camera picture stay on your device.',
    keywords: [
        'qr code reader',
        'scan qr code online',
        'qr code scanner',
        'online qr scanner',
        'read qr code from image',
        'camera qr scanner',
    ],
};

export default function QrReaderPage() {
    return (
        <ToolPage
            slug="qr-code-reader"
            name="QR Code Reader Online"
            category="UtilitiesApplication"
            description="Scan and decode QR codes instantly using your camera or by uploading images. Free online utility tool."
            features={[
                'Camera QR code scanning',
                'Upload QR image for decoding',
                'URL detection and navigation',
                'Local browser-based processing',
            ]}
            tool={<QrReaderClient />}
        >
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
        </ToolPage>
    );
}
