import { Metadata } from 'next';
import { ToolPage } from '@/components/tools/tool-page';
import { AudioEditorClient } from './client';

export const metadata: Metadata = {
    title: 'Audio Editor: Trim, Cut, Fade and Join Audio Online',
    description:
        'Cut and trim MP3, WAV, M4A or FLAC, add fades and reverb, join files, reduce noise and make podcast-ready audio. Runs in your browser; nothing is uploaded.',
    keywords: [
        'audio editor',
        'online audio editor',
        'mp3 cutter',
        'audio trimmer',
        'audio joiner',
        'normalize audio',
        'remove background noise from audio',
        'remove silence from audio',
        'change audio speed',
        'potong audio',
        'gabung mp3',
    ],
};

export default function AudioEditorPage() {
    return (
        <ToolPage
            slug="audio-editor"
            name="Audio Editor"
            category="MultimediaApplication"
            features={[
                'Opens MP3, WAV, M4A, AAC, Ogg, Opus, FLAC and WebM, or the sound of an MP4, MOV, WebM or MKV video',
                'Zoomable waveform with drag selection and typed start and end times',
                'Keep or cut the selection, fade in and out, change volume, reverse, make mono',
                'Loudness normalisation to -14, -16 or -23 LUFS (EBU R128)',
                'One-click podcast preset: noise reduction, gentle compression and -16 LUFS',
                'Reverb and echo spaces, from a small room to a cave',
                'Speed from 0.5x to 2x without changing pitch',
                'Reduce hiss, hum and room noise in speech (RNNoise)',
                'Shows loudness in LUFS before and after',
                'Remove silence below a level you choose',
                'Join several files in order',
                'Undo and redo, keyboard shortcuts',
                'Export MP3, M4A (AAC), Ogg (Opus), WAV or FLAC',
                'Runs in the browser; files are never uploaded',
            ]}
            tool={<AudioEditorClient />}
        >
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">How editing works</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    Drag across the waveform to select a part, or type the start and end, for example
                                    1:02.5. Keep selection drops everything else; Cut selection takes it out.
                                </li>
                                <li>
                                    Volume, Reverse and noise reduction change only the selection when there is one. The
                                    other effects change the whole clip.
                                </li>
                                <li>Drop more files on the page to add them after the current audio.</li>
                                <li>Every edit can be undone with Ctrl Z (Cmd Z on a Mac).</li>
                            </ul>
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Limits</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    There is no set length limit. The sound is held in memory while you edit, about 23
                                    MB for each minute of stereo, so very long recordings need a lot of free memory.
                                </li>
                                <li>
                                    WAV export and most edits need nothing extra. MP3, M4A, Ogg, FLAC, speed and
                                    loudness use an audio engine (ffmpeg) that you download with a button.
                                </li>
                                <li>
                                    Noise reduction (RNNoise, a small separate download) is made for speech. It can thin
                                    out music, so undo it if it does.
                                </li>
                                <li>
                                    Loudness targets: -14 LUFS suits streaming services, -16 LUFS podcasts, -23 LUFS
                                    broadcast. Peaks are kept under -1.5 dB.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
