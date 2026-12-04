import { Metadata } from "next";
import SpeechToTextClient from "./client";
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: "Free Speech to Text Converter",
    description: "Transcribe recordings, audio or video with Whisper in your browser, or use live dictation in 20 languages. Copy the text or export TXT, SRT and VTT.",
};

const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Speech to Text",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
    },
    "description": metadata.description,
    "featureList": [
        "On-device transcription with Whisper",
        "Microphone recording and audio or video files",
        "Optional live dictation",
        "20 languages",
        "TXT, SRT and VTT export",
    ]
};

export default function SpeechToTextPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <SpeechToTextClient />
            <ToolGuide
                title="What does the Speech to Text tool do?"
                summary="Speech to Text turns a microphone recording or audio or video file into editable text you can copy or export. On-device mode runs Whisper base in your browser."
                questions={[
                    {
                        question: "Is my audio uploaded?",
                        answer: "Not in On-device mode, which first downloads a model: about 250 MB for the default Accurate setting, or about 80 MB for Fast. Live dictation sends audio to your browser's speech service: Google in Chrome, Apple in Safari.",
                    },
                    {
                        question: "How do I get subtitles?",
                        answer: "In On-device mode, transcribe a file or recording into an empty transcript, then press SRT or VTT. For video, the browser must be able to decode the audio track.",
                    },
                ]}
            />
        </>
    );
}
