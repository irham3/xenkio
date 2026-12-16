import { Metadata } from 'next';
import MeetingNotesClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'AI Meeting Notes, Recorded on Your Device',
    description:
        'Record a meeting or open an audio or video file for a transcript, speakers, notes and a mind map. Runs in your browser, nothing is uploaded.',
    alternates: { canonical: '/tools/meeting-notes' },
};

export default function MeetingNotesPage() {
    return (
        <>
            <ToolJsonLd
                slug="meeting-notes"
                name="Meeting Notes"
                category="BusinessApplication"
                description={metadata.description ?? undefined}
                features={[
                    'Live transcript while recording',
                    'Transcribes audio and video files',
                    'Speakers told apart by voice',
                    'Summary, decisions and action items',
                    'Mind map with PNG and SVG export',
                    'Runs on your device, no upload',
                ]}
            />
            <MeetingNotesClient />
            <ToolGuide
                title="What does Meeting Notes do?"
                summary="Meeting Notes records your microphone and, on Chrome or Edge, the audio of a call in a browser tab. It writes a transcript, labels who is speaking and turns it into notes and a mind map, all in your browser."
                questions={[
                    {
                        question: 'Is the meeting uploaded?',
                        answer: 'No. You download the speech and notes models you choose, then they run in your browser. The recording and text stay on your device and are lost when you close the tab, so download what you want to keep.',
                    },
                    {
                        question: 'Does it work with Google Meet and Zoom?',
                        answer: 'Yes in a browser tab on a computer with Chrome or Edge: turn on Call audio, pick the meeting tab and share its audio. Phones and other browsers can record the microphone only.',
                    },
                    {
                        question: 'Can I use a recording I already have?',
                        answer: 'Yes. Choose or drop an audio or video file next to the record button, then press Transcribe this file. The file is read on your device and never uploaded. A file this browser cannot play will not open, and very long recordings may need more memory than a phone has.',
                    },
                    {
                        question: 'Can I get better notes?',
                        answer: 'On a computer with a recent GPU and a lot of memory, choose the Best notes model. Where Chrome offers its built-in AI for the meeting language, you can pick that too; the notes are written on your device. You can also choose Ollama if you run it: the transcript only goes to Ollama on the same computer. Ollama has to allow this site first, and Safari blocks the connection.',
                    },
                    {
                        question: 'How accurate is it?',
                        answer: 'Clear speech with one person talking at a time works best. Names, numbers, mixed languages and people talking over each other cause mistakes, so check the transcript and notes before you share them.',
                    },
                ]}
            />
        </>
    );
}
