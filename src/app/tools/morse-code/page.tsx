import { Metadata } from 'next';
import MorseCodeClient from './client';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Morse Code Encoder & Decoder | Free Online Tool',
    description:
        'Convert text to Morse code or decode Morse code back to text instantly. Free online Morse code translator with real-time conversion.',
    keywords: [
        'morse code',
        'morse code encoder',
        'morse code decoder',
        'morse code translator',
        'morse code converter',
        'text to morse',
        'morse to text',
    ],
};

export default function MorseCodePage() {
    return (
        <ToolPage
            slug="morse-code"
            name="Morse Code Encoder & Decoder"
            category="UtilitiesApplication"
            description="Convert text to Morse code or decode Morse code back to text instantly. Free online Morse code translator."
            features={[
                'Encode text to Morse code',
                'Decode Morse code to text',
                'Real-time conversion',
                'Support for letters, numbers, and punctuation',
                'Audio playback of Morse code',
            ]}
            tool={<MorseCodeClient />}
        >
            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="space-y-4 border-t border-gray-200 pt-12">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Morse input rules</h2>
                        <ul className="max-w-2xl list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
                            <li>Use dots (.) and dashes (-), a space between letters and a slash (/) between words.</li>
                            <li>Letters, numbers and common punctuation are supported.</li>
                            <li>Accents are dropped and unsupported characters are listed.</li>
                            <li>Playback runs at 20 words per minute.</li>
                        </ul>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
