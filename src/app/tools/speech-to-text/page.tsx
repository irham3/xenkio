import { Metadata } from "next";
import SpeechToTextClient from "./client";
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: "Free Speech to Text Converter",
    description: "Transcribe recordings, audio or video with Whisper in your browser, or use live dictation in 14 languages. Copy the text or export TXT and SRT.",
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
        "14 languages",
        "TXT and SRT export",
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
                summary="Speech to Text turns a microphone recording or an audio or video file into editable text. Its On-device mode runs the Whisper base model inside your browser. A separate Live dictation mode types words as you speak through your browser's speech service. You can copy the transcript or export it as a file."
                steps={[
                    "Choose On-device or Live dictation, then pick the spoken language.",
                    "Press Record from microphone or Transcribe audio or video file, or tap the microphone button in live mode.",
                    "Correct any mistakes in the Transcript box.",
                    "Use Copy, Export for a .txt file, or SRT for subtitles.",
                ]}
                questions={[
                    {
                        question: "Is my audio uploaded when I transcribe it?",
                        answer: "Not in On-device mode: Whisper processes the audio in your tab, after downloading a model of about 80 MB. Live dictation is different. Your browser sends the audio to its own speech service, which is Google in Chrome and Apple in Safari.",
                    },
                    {
                        question: "Which languages can it transcribe?",
                        answer: "The language list has 14 entries: Indonesian, English (US and UK), Japanese, Korean, Simplified Chinese, Spanish, French, German, Italian, Brazilian Portuguese, Russian, Hindi and Arabic. Indonesian is selected by default, so change it before recording in another language.",
                    },
                    {
                        question: "How do I get subtitles from a video file?",
                        answer: "Use On-device mode, choose Transcribe audio or video file, then press SRT. The button appears when the transcript was empty before that file or recording, because timestamps from several sources are not combined. The browser must be able to decode the audio track.",
                    },
                ]}
            />
        </>
    );
}
