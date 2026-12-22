import { Metadata } from 'next';
import Base64EncoderClient from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Base64 Encoder & Decoder | Free Online Tool',
    description:
        'Encode text to Base64 or decode Base64 strings instantly. Free online Base64 converter with UTF-8 support. Real-time encoding and decoding.',
    keywords: [
        'base64 encoder',
        'base64 decoder',
        'base64 converter',
        'encode base64',
        'decode base64',
        'online base64 tool',
        'base64 online',
    ],
};

export default function Base64EncoderPage() {
    return (
        <ToolPage
            slug="base64-encoder"
            name="Base64 Encoder & Decoder"
            category="UtilitiesApplication"
            description="Encode text to Base64 or decode Base64 strings instantly. Free online Base64 converter with UTF-8 support."
            features={['Encode to Base64', 'Decode from Base64', 'UTF-8 support', 'Real-time conversion']}
            tool={<Base64EncoderClient />}
        >
            <GuideSection title="About Base64">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Base64 writes binary data as ASCII text for HTML, CSS, JSON, email and APIs.</li>
                    <li>It is an encoding, not encryption, so anyone can decode it.</li>
                    <li>Text is encoded as UTF-8, including emoji.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
