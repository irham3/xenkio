import { Metadata } from 'next';
import { ToolPage } from '@/components/tools/tool-page';
import { AudioEditorClient } from '../audio-editor/client';

export const metadata: Metadata = {
    title: 'Extract Audio from Video: MP4 to MP3, M4A or WAV',
    description:
        'Take the sound out of an MP4, MOV, WebM or MKV video and save it as MP3, M4A, WAV, Ogg or FLAC. Trim it first if you like. Nothing is uploaded.',
    keywords: [
        'extract audio from video',
        'video to mp3',
        'mp4 to mp3',
        'mov to mp3',
        'convert video to audio',
        'ambil audio dari video',
        'video ke mp3',
    ],
};

export default function ExtractAudioPage() {
    return (
        <ToolPage
            slug="extract-audio"
            name="Extract Audio from Video"
            category="MultimediaApplication"
            features={[
                'Takes the sound track out of MP4, MOV, WebM and MKV videos',
                'Saves it as MP3, M4A (AAC), Ogg (Opus), WAV or FLAC',
                'Trim, fade or normalise the sound before saving',
                'Runs in the browser; the video is never uploaded',
            ]}
            tool={<AudioEditorClient mode="video" />}
        >
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">How it works</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>Choose a video. Its sound opens in the audio editor; the picture is ignored.</li>
                                <li>Export straight away, or select and keep only the part you need first.</li>
                                <li>
                                    MP3 plays everywhere. M4A is smaller at the same quality. WAV and FLAC keep every
                                    detail for further editing.
                                </li>
                            </ul>
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Limits</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>No set length limit. Very long videos need a lot of free memory.</li>
                                <li>
                                    Videos your browser cannot read are opened with an audio engine (ffmpeg) that
                                    downloads once, about 7 MB. MP3, M4A, Ogg and FLAC export use it too.
                                </li>
                                <li>A video without a sound track cannot be used.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
