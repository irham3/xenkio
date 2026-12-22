import { Metadata } from 'next';
import { SoundRecorderClient } from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Sound Recorder | Free Online, No Upload Required',
    description:
        'Record audio from your microphone directly in your browser. Pause, resume, and download as WebM or MP4. No installation, no upload, and the recording stays on your device.',
    keywords: [
        'sound recorder',
        'voice recorder online',
        'audio recorder',
        'free voice recorder',
        'microphone recorder',
        'record audio online',
        'browser voice recorder',
        'audio recorder no install',
        'rekam suara online',
        'perekam suara gratis',
    ],
};

export default function SoundRecorderPage() {
    return (
        <ToolPage
            slug="sound-recorder"
            name="Sound Recorder"
            category="MultimediaApplication"
            features={[
                'Record audio from microphone',
                'Live audio level meter',
                'Pause and resume recording',
                'WebM (Opus) and MP4 (AAC) output formats',
                'Instant audio playback before download',
                'No server upload | 100% client-side',
                'No watermarks, no sign-up',
            ]}
            tool={<SoundRecorderClient />}
        >
            {/* SEO Content */}
            <GuideSection title="Before you record">
                <p>Your browser asks for microphone permission when you start.</p>
                <p>If the browser cannot record the format you pick, it saves the other one.</p>
                <p>MP4 audio downloads as an .m4a file.</p>
                <p>Download the file before you close the page, because the recording is not saved anywhere else.</p>
            </GuideSection>
        </ToolPage>
    );
}
