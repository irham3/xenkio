import type { Metadata } from 'next';
import { VideoEditorClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Video Editor: Trim, Crop, Rotate and Change Speed',
    description:
        'Trim video losslessly in an instant, or crop to 9:16, rotate, change speed, mute and resize, then export MP4 or WebM. Runs in your browser; nothing is uploaded.',
    keywords: [
        'video editor',
        'trim video',
        'cut video',
        'crop video',
        'rotate video',
        'video speed',
        'mute video',
        'resize video',
        'lossless trim',
        'video to frames',
        'video thumbnails',
        'potong video',
    ],
};

export default function VideoEditorPage() {
    return (
        <ToolPage
            slug="video-editor"
            name="Video Editor"
            category="MultimediaApplication"
            description={metadata.description ?? undefined}
            features={[
                'Lossless trim by stream copy, cut on the nearest keyframe',
                'Exact, frame-accurate cut by re-encoding',
                'Crop with 16:9, 9:16, 1:1, 4:5 or free aspect',
                'Rotate and flip',
                'Speed from 0.25x to 4x with sound at the same pitch',
                'Mute or change volume up to 200%',
                'Resize to 1080p or 720p',
                'MP4 (H.264 and AAC) or WebM output',
                'Hardware encoding through WebCodecs, ffmpeg.wasm fallback',
                'Save the current frame or a contact sheet as PNG',
                'Undo and redo, keyboard shortcuts',
            ]}
            tool={<VideoEditorClient />}
        >
            <ToolGuide
                title="What does the Video Editor do?"
                summary="Video Editor trims, crops, rotates, flips, speeds up or slows down, mutes and resizes a video in your browser, then saves it as MP4 or WebM. When you only trim or mute, it copies the original frames without re-encoding, so the export is instant and keeps the original quality."
                questions={[
                    {
                        question: 'What is a lossless trim?',
                        answer: 'A video is stored as keyframes, full pictures every second or two, with the frames between them saved as changes. A lossless trim copies the stored frames as they are, starting at a keyframe, so nothing is decoded or compressed again. The editor shows which keyframe your cut will start on. If you need the cut on an exact frame, turn on Exact cut and the video is re-encoded instead.',
                    },
                    {
                        question: 'Which edits re-encode the video?',
                        answer: 'Cropping, flipping, changing speed or volume, resizing and an exact cut all need new frames, so they re-encode. Trimming, muting and, in MP4, quarter turns do not. The Cut step says which one your edit gets before you export.',
                    },
                    {
                        question: 'How fast is the export?',
                        answer: "Re-encoding uses your device's own video encoder through WebCodecs, usually the graphics chip. On a test with a 30 second 1080p clip it took 3.4 seconds, against 64 seconds for ffmpeg.wasm on the same clip. A lossless trim of the same clip took a few milliseconds.",
                    },
                    {
                        question: 'Does the sound change pitch when I change speed?',
                        answer: 'No. The sound is stretched or squeezed in time while its pitch stays the same, so voices sound natural at 0.5x or 2x.',
                    },
                    {
                        question: 'Is my video uploaded?',
                        answer: 'No. The video is read and written in your browser. Browsers without a built-in video encoder need ffmpeg.wasm, which you download with a button. It runs on your device too.',
                    },
                    {
                        question: 'Can I save stills from the video?',
                        answer: 'Yes. Save frame writes the picture at the playhead as a PNG, and Contact sheet writes 6 to 16 evenly spaced frames from your cut on one PNG, each labelled with its time. Both use your crop, rotation and flips.',
                    },
                ]}
            />
        </ToolPage>
    );
}
