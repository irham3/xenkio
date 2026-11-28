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
                summary="Video Compressor re-encodes an MP4, WebM, MOV, MKV or AVI file of up to 500MB into a smaller H.264 MP4. You pick a quality preset or set the target size ratio, resolution and audio handling. Encoding runs in your browser with FFmpeg, so the video is not uploaded."
                steps={[
                    "Wait for the video engine to load, then drop in a video file.",
                    "Choose a preset on the Simple tab, or set ratio, resolution and audio on Advanced.",
                    "Press the Compress button and wait, or cancel.",
                    "Download the compressed MP4.",
                ]}
                questions={[
                    {
                        question: "What do the four presets target?",
                        answer: "High Quality aims for 70% of the original size and Balanced for 50%, both at the original resolution. Small File aims for 30% at up to 720p, and Tiny for 15% at up to 480p. These are bitrate targets, so the final size varies.",
                    },
                    {
                        question: "What if the output is not smaller than the original?",
                        answer: "The tool encodes a second time at a lower bitrate and keeps your resolution and audio choices. If the result is still not smaller, it shows a warning and lists the saving as Nothing. Already efficient videos often cannot shrink much, so keep the source.",
                    },
                    {
                        question: "Does it need an internet connection?",
                        answer: "Yes, to fetch the FFmpeg engine of about 31MB from the jsDelivr or unpkg content network when the tool loads, unless your browser has it cached. Your video stays on the device during encoding. The engine runs on a single thread, so long or high resolution clips take a while.",
                    },
                ]}
            />
        </>
    );
}
