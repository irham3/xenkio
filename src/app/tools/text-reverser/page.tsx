import { Metadata } from 'next';
import { TextReverserTool } from '@/features/text-reverser/components/text-reverser-tool';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Text Reverser | Reverse Text, Words & Lines Online',
    description:
        'Reverse text characters, words, or lines instantly. Multiple reversal modes for creating mirror text and flipped content. Free online text reverser.',
    keywords: ['text reverser', 'reverse text', 'mirror text', 'flip text', 'reverse words', 'backward text'],
};

export default function TextReverserPage() {
    return (
        <ToolPage
            slug="text-reverser"
            name="Text Reverser"
            category="UtilitiesApplication"
            description="Reverse text characters, words, or lines instantly with multiple reversal modes."
            features={[
                'Reverse characters',
                'Reverse each word',
                'Reverse word order',
                'Reverse each line',
                'Reverse line order',
            ]}
            tool={<TextReverserTool />}
        >
            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="grid gap-10">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">What stays intact</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    Characters are reversed as whole symbols, so emoji, flags and combined accents do
                                    not break apart.
                                </li>
                                <li>
                                    <strong className="font-semibold text-ink">Each word</strong> reverses the letters
                                    inside every word and leaves spacing and word order alone.
                                </li>
                                <li>
                                    <strong className="font-semibold text-ink">Word order</strong> works line by line,
                                    so words never move to another line.
                                </li>
                                <li>
                                    <strong className="font-semibold text-ink">Each line</strong> reverses the
                                    characters within a line, while{' '}
                                    <strong className="font-semibold text-ink">Line order</strong> moves whole lines and
                                    keeps a final newline at the end.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
