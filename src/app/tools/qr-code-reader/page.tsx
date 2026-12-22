import { Metadata } from 'next';
import QrReaderClient from './client';
import { GuideSection } from '@/components/tools/tool-guide';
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
            <GuideSection title="Before you open a link">
                <p>A QR code can point to any address, including a phishing page.</p>
                <p>Read the decoded link and check the domain before you open it.</p>
                <p>Camera scanning needs an HTTPS connection and camera permission in your browser.</p>
            </GuideSection>
        </ToolPage>
    );
}
