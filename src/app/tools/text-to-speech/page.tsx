import { Metadata } from 'next';
import TextToSpeechClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Free Text to Speech Converter | Online TTS Tool',
    description:
        "Read typed or pasted text aloud with your browser's voices, natural English voices, or VoxCPM2 voices in 30 languages including Indonesian. The natural voices run on your device after one download.",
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
                    'Natural voices in 30 languages, Indonesian included (VoxCPM2, needs WebGPU)',
                    'Language and voice selection',
                    'Speed and pitch controls',
                    'Play, pause, resume and stop',
                ]}
            />
            <TextToSpeechClient />
            <ToolGuide
                title="What does the Text to Speech tool do?"
                summary="Text to Speech reads typed or pasted text aloud. Use the voices of your browser and operating system, with speed and pitch from 0.5 to 2, or download Kokoro for six natural English voices, or VoxCPM2 to speak 30 languages including Indonesian."
                questions={[
                    {
                        question: 'Can I download the speech as an MP3?',
                        answer: 'No. The tool only plays the speech. To record it, use separate audio capture software.',
                    },
                    {
                        question: 'Is my text sent anywhere?',
                        answer: 'With Kokoro or VoxCPM2, no: the model runs in this tab and your text stays on your device. With browser voices it can be, because some of them work online and may send the text to the voice provider.',
                    },
                    {
                        question: 'Is there a natural Indonesian voice?',
                        answer: 'Yes: VoxCPM2 speaks Indonesian and 29 other languages. It needs a browser with WebGPU, a download of about 1.5 GB and some patience at the first start. It is the 4-bit version, so numbers and rare words are sometimes misread. Kokoro speaks English only.',
                    },
                ]}
            />
        </>
    );
}
