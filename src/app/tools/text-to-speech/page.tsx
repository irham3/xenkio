import { Metadata } from 'next';
import TextToSpeechClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Free Text to Speech Converter | Online TTS Tool',
    description:
        "Read typed or pasted text aloud with your browser's voices, or with natural English voices that run on your device after one download.",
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
                    'Natural English voices (Kokoro) that run on your device',
                    'Language and voice selection',
                    'Speed and pitch controls',
                    'Play, pause, resume and stop',
                ]}
            />
            <TextToSpeechClient />
            <ToolGuide
                title="What does the Text to Speech tool do?"
                summary="Text to Speech reads typed or pasted text aloud. Use the voices of your browser and operating system, with speed and pitch from 0.5 to 2, or download Kokoro for six natural English voices."
                questions={[
                    {
                        question: 'Can I download the speech as an MP3?',
                        answer: 'No. The tool only plays the speech. To record it, use separate audio capture software.',
                    },
                    {
                        question: 'Is my text sent anywhere?',
                        answer: 'With Kokoro, no: the model runs in this tab and your text stays on your device. With browser voices it can be, because some of them work online and may send the text to the voice provider.',
                    },
                    {
                        question: 'Is there a natural Indonesian voice?',
                        answer: 'Not yet. Kokoro speaks English only here, and we found no natural Indonesian voice with a licence that allows us to offer it. Pick Browser voices for Indonesian.',
                    },
                ]}
            />
        </>
    );
}
