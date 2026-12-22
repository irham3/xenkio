import { Metadata } from 'next';
import { GuideSection } from '@/components/tools/tool-guide';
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
            <GuideSection title="How it works">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Choose a video. Its sound opens in the audio editor; the picture is ignored.</li>
                    <li>Export straight away, or select and keep only the part you need first.</li>
                    <li>
                        MP3 plays everywhere. M4A is smaller at the same quality. WAV and FLAC keep every detail for
                        further editing.
                    </li>
                </ul>
            </GuideSection>
            <GuideSection title="Limits">
                <ul className="list-disc space-y-2 pl-5">
                    <li>No set length limit. Very long videos need a lot of free memory.</li>
                    <li>
                        Videos your browser cannot read, and MP3, M4A, Ogg and FLAC export, need an audio engine
                        (ffmpeg). You download it with a button.
                    </li>
                    <li>A video without a sound track cannot be used.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
