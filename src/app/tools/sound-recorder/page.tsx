import { Metadata } from 'next';
import { SoundRecorderClient } from './client';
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
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-12 sm:px-8">
                    <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-gray-600">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Before you record</h2>
                        <p>Your browser asks for microphone permission when you start.</p>
                        <p>If the browser cannot record the format you pick, it saves the other one.</p>
                        <p>MP4 audio downloads as an .m4a file.</p>
                        <p>
                            Download the file before you close the page, because the recording is not saved anywhere
                            else.
                        </p>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
