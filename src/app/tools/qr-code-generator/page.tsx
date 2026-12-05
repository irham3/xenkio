import { Metadata } from 'next';
import { QrGeneratorClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'QR Code Generator - Create Custom QR Codes for Free',
    description:
        'Create custom QR codes with logos, colors, and multiple export formats including PNG, and SVG. 100% free and secure.',
};

export default function QrGeneratorPage() {
    return (
        <ToolPage
            slug="qr-code-generator"
            name="QR Code Generator"
            category="UtilitiesApplication"
            features={[
                'Custom colors and logos',
                'High resolution download',
                'Multiple formats (PNG, SVG)',
                'Free to use',
            ]}
            tool={<QrGeneratorClient />}
        >
            <ToolGuide
                title="What can the QR Code Generator make?"
                summary="QR Code Generator turns a link or text into a styled QR code in your browser, stored directly with no redirect, for PNG or SVG download."
                questions={[
                    {
                        question: 'How much text fits in one code?',
                        answer: '2,953 bytes at Low error correction, 2,331 at Medium (default), 1,663 at Quartile and 1,273 at High. Characters outside basic Latin take more than one byte.',
                    },
                    {
                        question: 'Will a code with a logo scan?',
                        answer: 'A PNG, JPG or SVG logo up to 2 MB switches error correction to High (about 30% damage tolerance). Test the exported file with a phone before printing.',
                    },
                ]}
            />
        </ToolPage>
    );
}
