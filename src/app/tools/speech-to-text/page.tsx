import { Metadata } from 'next';
import SpeechToTextClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Free Speech to Text Converter',
    description:
        'Transcribe recordings, audio or video with Whisper in your browser, in 20 languages, with no upload. Copy the text or export TXT, SRT and VTT.',
};

export default function SpeechToTextPage() {
    return (
        <>
            <ToolJsonLd
                slug="speech-to-text"
                name={'Speech to Text'}
                category="UtilitiesApplication"
                description={metadata.description ?? undefined}
                features={[
                    'On-device transcription with Whisper',
                    'Microphone recording and audio or video files',
                    '20 languages',
                    'TXT, SRT and VTT export',
                ]}
            />
            <SpeechToTextClient />
            <ToolGuide
                title="What does the Speech to Text tool do?"
                summary="Speech to Text turns a microphone recording or audio or video file into editable text you can copy or export. On-device mode runs Whisper base in your browser."
                questions={[
                    {
                        question: 'Is my audio uploaded?',
                        answer: 'No. You download a speech model with a button: Fast is the default and smaller, Accurate is larger and catches more words. The tool then transcribes in your browser and works offline. Your recording and transcript are not sent anywhere. The model download comes from Hugging Face and jsDelivr, which see your IP address.',
                    },
                    {
                        question: 'How do I get subtitles?',
                        answer: 'Transcribe a file or recording into an empty transcript, then press SRT or VTT. For video, the browser must be able to decode the audio track.',
                    },
                ]}
            />
        </>
    );
}
