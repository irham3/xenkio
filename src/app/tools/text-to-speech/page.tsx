import { Metadata } from "next";
import TextToSpeechClient from "./client";
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: "Free Text to Speech Converter | Online TTS Tool",
    description: "Read typed or pasted text aloud with your browser's voices. Pick a language and voice, set speed and pitch, then play, pause or stop.",
};

const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Text to Speech",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
    },
    "description": metadata.description,
    "featureList": [
        "Browser speech voices",
        "Language and voice selection",
        "Speed and pitch controls",
        "Play, pause, resume and stop",
    ]
};

export default function TextToSpeechPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <TextToSpeechClient />
            <ToolGuide
                title="What does the Text to Speech tool do?"
                summary="Text to Speech reads typed or pasted text aloud with your browser and operating system voices, with speed and pitch from 0.5 to 2."
                questions={[
                    {
                        question: "Can I download the speech as an MP3?",
                        answer: "No. Browser speech synthesis sends audio straight to your speakers and gives the page no file. Use separate audio capture software to record it.",
                    },
                    {
                        question: "Is my text sent anywhere?",
                        answer: "It can be. Some browser voices work online, so the text may be sent to the voice provider. The voice list varies between devices.",
                    },
                ]}
            />
        </>
    );
}
