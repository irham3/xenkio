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
                summary="Text to Speech reads typed or pasted text aloud using the voices built into your browser and operating system. You choose a language and voice, then adjust speed and pitch from 0.5 to 2. It plays sound only and does not create an audio file to download."
                steps={[
                    "Type or paste text into the Text box.",
                    "Select a language and, if you like, a specific voice.",
                    "Set the Speed and Pitch sliders.",
                    "Press Play speech, then pause, resume or stop as needed.",
                ]}
                questions={[
                    {
                        question: "Can I download the speech as an MP3?",
                        answer: "No. The tool uses the browser's speech synthesis feature, which sends audio straight to your speakers and gives the page no file to save. To keep a recording you would need separate audio capture software.",
                    },
                    {
                        question: "Why do I see different voices on another device?",
                        answer: "Voices are supplied by your browser and operating system, so the list varies between devices. Voices matching the selected language are shown, and all voices appear if none match. Some browser voices work online, meaning the text may be sent to the voice provider.",
                    },
                    {
                        question: "Can it read long text?",
                        answer: "Yes. The text is divided at sentence boundaries into pieces of up to 160 characters and queued in order. This avoids a Chrome behaviour where a single long utterance stops after about 15 seconds.",
                    },
                ]}
            />
        </>
    );
}
