import type { Metadata } from 'next'
import { VideoCompressorClient } from './client'
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'Video Compressor',
    description: 'Compress MP4, WebM, MOV, MKV or AVI videos up to 500MB into H.264 MP4 in your browser. Your video is not uploaded and gets no watermark.',
    keywords: 'video compressor, compress video, reduce video size, mp4 compressor, online video compressor, free video compressor',
}

const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Video Compressor",
    "applicationCategory": "MultimediaApplication",
    "operatingSystem": "Any",
    "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
    },
    "description": metadata.description,
    "featureList": [
        "MP4, WebM, MOV, MKV and AVI input up to 500MB",
        "H.264 MP4 output",
        "Quality presets and resolution options",
        "Copy, re-encode or remove audio",
        "Processing in the browser",
    ]
};

export default function VideoCompressorPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <VideoCompressorClient />
            <ToolGuide
                title="What does the Video Compressor do?"
                summary="Video Compressor re-encodes an MP4, WebM, MOV, MKV or AVI file up to 500MB into an MP4 in your browser using your device's video encoder, without uploading the video."
                questions={[
                    {
                        question: "Will the output always be smaller?",
                        answer: "No. Size targets are bitrate based. If output is not smaller, it retries at a lower bitrate and warns if that fails too. Efficient videos often cannot shrink much.",
                    },
                    {
                        question: "Does it need an internet connection?",
                        answer: "No. Nothing is downloaded: the tool uses the video encoder built into your browser (WebCodecs), so it works offline and uses your GPU where available. It needs a recent Chrome, Edge, Safari or Firefox.",
                    },
                ]}
            />
        </>
    );
}
