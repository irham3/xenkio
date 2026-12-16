import type { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { StemSplitterClient } from './client';

export const metadata: Metadata = {
    title: 'Vocal Remover and Stem Splitter, in Your Browser',
    description:
        'Split a song into vocals, drums, bass and other instruments, or take the vocals out for karaoke. Runs on your device, with no upload and WAV export.',
    keywords: ['vocal remover', 'stem splitter', 'karaoke maker', 'acapella extractor', 'instrumental maker'],
};

export default function StemSplitterPage() {
    return (
        <ToolPage
            slug="stem-splitter"
            name="Stem Splitter"
            category="MultimediaApplication"
            description={metadata.description ?? undefined}
            features={[
                'Split a song into vocals, drums, bass and other instruments',
                'Instrumental version without the vocals, for karaoke',
                'Choice of Open-Unmix (142 MB) or HTDemucs (304 MB), both MIT',
                'WAV for each stem, or all of them in one ZIP',
            ]}
            tool={<StemSplitterClient />}
        >
            <ToolGuide
                title="How does the Stem Splitter work?"
                summary="A separation model runs in your browser and estimates what each part of the song sounds like on its own. The song is not uploaded. The model is downloaded once, then works offline."
                questions={[
                    {
                        question: 'How do I remove the vocals from a song?',
                        answer: 'Split the song, then take the file called Instrumental. It is the drums, bass and other stems added back together.',
                    },
                    {
                        question: 'Which model should I pick?',
                        answer: 'HTDemucs gives clearly cleaner stems and is the better choice on a computer with WebGPU. Open-Unmix is for older computers, and more of each instrument leaks into the others.',
                    },
                    {
                        question: 'Are the stems perfect?',
                        answer: 'No. Separation is an estimate, so reverb tails, backing vocals and busy passages can leak or sound thin. Listen before you use them, and only split music you have the right to use.',
                    },
                ]}
            />
        </ToolPage>
    );
}
