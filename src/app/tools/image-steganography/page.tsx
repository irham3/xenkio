import { Metadata } from 'next';
import { SteganographyClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Image Steganography - Hide Text in Images Secretly',
    description:
        'Hide text inside an image with LSB steganography and read it back from the PNG. Runs in your browser. The message is hidden, not encrypted.',
    keywords: [
        'image steganography',
        'hide text in image',
        'lsb steganography',
        'secret message image',
        'image encoder decoder',
    ],
};

export default function SteganographyPage() {
    return (
        <ToolPage
            slug="image-steganography"
            name="Image Steganography"
            category="SecurityApplication"
            features={[
                'Hide text in PNG, JPG or WebP images up to 5 MB',
                'lsb algorithm (Least Significant Bit)',
                'Client-side processing',
                'Lossless PNG output',
            ]}
            tool={<SteganographyClient />}
        >
            <ToolGuide
                title="How does Image Steganography hide a message?"
                summary="Image Steganography hides text in the lowest color bits of a PNG, JPG or WebP image up to 5 MB, saves a nearly identical PNG, and reads messages back in your browser."
                questions={[
                    {
                        question: 'Is the hidden message encrypted?',
                        answer: 'No. It is only concealed, and anyone who knows the method can extract it. Encrypt sensitive text separately; this is not protection for passwords or private records.',
                    },
                    {
                        question: 'Why can the message no longer be revealed?',
                        answer: 'Resizing, cropping, converting to JPG or recompression destroys it. Share the downloaded PNG unmodified.',
                    },
                ]}
            />
        </ToolPage>
    );
}
