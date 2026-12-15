import type { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { MusicRemoverClient } from './client';

export const metadata: Metadata = {
    title: 'Music Remover — Remove Background Music from Audio & Video',
    description:
        'Remove background music from audio and video files directly in your browser using AI vocal separation. Keep speech clear with A/B preview and WAV/MP4 export.',
    keywords: [
        'music remover',
        'remove background music',
        'vocal isolator',
        'remove music from video',
        'speech isolation',
        'hapus musik background',
    ],
};

export default function MusicRemoverPage() {
    return (
        <ToolPage
            slug="music-remover"
            name="Music Remover"
            category="MultimediaApplication"
            description={metadata.description ?? undefined}
            features={[
                'Remove background music from audio and video files in your browser',
                'Multiple AI models: GTCRN (0.5 MB built-in) and MDX-Net Kim Vocal 2 / Voc_FT',
                'Batch queue, custom trim range, and quick 15-second preview',
                'Live A/B comparison player with adjustable removal strength (0-100%)',
                'Export lossless WAV audio or remuxed MP4 video with no upload',
            ]}
            tool={<MusicRemoverClient />}
        >
            <ToolGuide
                title="How does the Music Remover work?"
                summary="Music Remover runs ONNX speech-isolation models (GTCRN and MDX-Net) locally in a browser Web Worker. Your audio or video never leaves your device, and you can compare the cleaned speech against the original before downloading WAV or MP4."
                questions={[
                    {
                        question: 'Which model should I pick?',
                        answer: 'Use GTCRN (0.5 MB) for instant speech cleanup on voice memos or podcasts. Pick Kim Vocal 2 FP16 (~32 MB) or Kim Vocal 2 / Voc_FT (~64 MB) for studio-grade separation on videos with heavy background music.',
                    },
                    {
                        question: 'Do the AI models download every time?',
                        answer: 'No. GTCRN is built in locally, and MDX-Net models are downloaded once from HuggingFace/GitHub and cached in your browser storage for offline reuse.',
                    },
                    {
                        question: 'Can I keep a little bit of background music?',
                        answer: 'Yes. After processing, use the Removal Strength slider (0% to 100%) in the A/B player to blend the original audio with the isolated speech before exporting.',
                    },
                ]}
            />
        </ToolPage>
    );
}
