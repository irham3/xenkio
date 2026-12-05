import { Metadata } from 'next';
import Base64EncoderClient from './client';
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
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">About Base64</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>Base64 writes binary data as ASCII text for HTML, CSS, JSON, email and APIs.</li>
                                <li>It is an encoding, not encryption, so anyone can decode it.</li>
                                <li>Text is encoded as UTF-8, including emoji.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
