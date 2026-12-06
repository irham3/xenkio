import type { Metadata } from 'next';
import { VideoCompressorClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Video Compressor',
    description:
        'Compress MP4, WebM, MOV, MKV or AVI videos of any size into H.264 MP4 in your browser. Your video is not uploaded and gets no watermark.',
    keywords:
        'video compressor, compress video, reduce video size, mp4 compressor, online video compressor, free video compressor',
};

export default function VideoCompressorPage() {
    return (
        <>
            <ToolJsonLd
                slug="video-compressor"
                name={'Video Compressor'}
                category="MultimediaApplication"
                description={metadata.description ?? undefined}
                features={[
                    'MP4, WebM, MOV, MKV and AVI input of any size',
                    'H.264 MP4 output',
                    'Quality presets and resolution options',
                    'Copy, re-encode or remove audio',
                    'Processing in the browser',
                ]}
            />
            <VideoCompressorClient />
            <ToolGuide
                title="What does the Video Compressor do?"
                summary="Video Compressor re-encodes an MP4, WebM, MOV, MKV or AVI file of any size into an MP4 in your browser using your device's video encoder, without uploading the video."
                questions={[
                    {
                        question: 'Will the output always be smaller?',
                        answer: 'No. Size targets are bitrate based. If output is not smaller, it retries at a lower bitrate and warns if that fails too. Efficient videos often cannot shrink much.',
                    },
                    {
                        question: 'Does it need an internet connection?',
                        answer: 'No. Compressing a file from your device downloads nothing: the tool uses the video encoder built into your browser (WebCodecs), so it works offline and uses your GPU where available. It needs a recent Chrome, Edge, Safari or Firefox.',
                    },
                    {
                        question: 'Can I use a link to a video on Google Drive?',
                        answer: 'Yes, if the file is shared with "Anyone with the link". Xenkio reads it from Google in parts, straight into your browser, and compresses it there, so even a very large video does not have to fit in memory. Nothing is uploaded; only the file ID is sent to Google to fetch it.',
                    },
                    {
                        question: 'Is there a size limit?',
                        answer: 'No fixed limit. The video is read from disk in slices, so a very large file does not need to fit in memory. When the result will be large, Chrome and Edge ask where to save it and write it straight to that file. Other browsers keep the result in memory, so a multi-gigabyte result can run out of it there.',
                    },
                    {
                        question: 'Why can I pick both a size and a resolution?',
                        answer: 'Size is how small you want the file. Resolution is how many pixels it keeps. "Same as original" keeps the dimensions and only lowers the bitrate, which is usually the best first try. Lower resolutions let a small size still look sharp.',
                    },
                ]}
            />
        </>
    );
}
