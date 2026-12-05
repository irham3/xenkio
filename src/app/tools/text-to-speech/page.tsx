import { Metadata } from 'next';
import TextToSpeechClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Free Text to Speech Converter | Online TTS Tool',
    description:
        "Read typed or pasted text aloud with your browser's voices. Pick a language and voice, set speed and pitch, then play, pause or stop.",
};

export default function TextToSpeechPage() {
    return (
        <>
            <ToolJsonLd
                slug="text-to-speech"
                name={'Text to Speech'}
                category="UtilitiesApplication"
                description={metadata.description ?? undefined}
                features={[
                    'Browser speech voices',
                    'Language and voice selection',
                    'Speed and pitch controls',
                    'Play, pause, resume and stop',
                ]}
            />
            <TextToSpeechClient />
            <ToolGuide
                title="What does the Text to Speech tool do?"
                summary="Text to Speech reads typed or pasted text aloud with your browser and operating system voices, with speed and pitch from 0.5 to 2."
                questions={[
                    {
                        question: 'Can I download the speech as an MP3?',
                        answer: 'No. Browser speech synthesis sends audio straight to your speakers and gives the page no file. Use separate audio capture software to record it.',
                    },
                    {
                        question: 'Is my text sent anywhere?',
                        answer: 'It can be. Some browser voices work online, so the text may be sent to the voice provider. The voice list varies between devices.',
                    },
                ]}
            />
        </>
    );
}
