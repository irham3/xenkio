import { Metadata } from "next";
import SpeechToTextClient from "./client";
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: "Free Speech to Text Converter",
    description: "Transcribe recordings, audio or video with Whisper in your browser, in 20 languages, with no upload. Copy the text or export TXT, SRT and VTT.",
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
                        answer: "No. The tool downloads a model when the page opens, about 250 MB for the default Accurate setting or about 80 MB for Fast, then transcribes in your browser and works offline. Nothing is sent anywhere.",
                    },
                    {
                        question: "How do I get subtitles?",
                        answer: "Transcribe a file or recording into an empty transcript, then press SRT or VTT. For video, the browser must be able to decode the audio track.",
                    },
                ]}
            />
        </>
    );
}
