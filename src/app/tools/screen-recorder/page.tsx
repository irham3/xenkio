import { Metadata } from 'next';
import { ScreenRecorderClient } from './client';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Screen Recorder | Free Online, No Upload Required',
    description:
        'Record your screen, window, or browser tab directly in your browser. Include microphone and system audio. No installation, no upload, and the recording stays on your device.',
    keywords: [
        'screen recorder',
        'screen recorder online',
        'free screen recorder',
        'screen recording tool',
        'record screen online',
        'browser screen recorder',
        'screen capture',
        'screen record no install',
        'rekam layar online',
        'screen recorder gratis',
    ],
};

export default function ScreenRecorderPage() {
    return (
        <ToolPage
            slug="screen-recorder"
            name="Screen Recorder"
            category="MultimediaApplication"
            features={[
                'Record entire screen, window, or browser tab',
                'Include microphone audio',
                'Include system audio',
                'Pause and resume recording',
                'WebM and MP4 output formats',
                'Adjustable video quality (1-5 Mbps)',
                'No server upload | 100% client-side',
                'Instant download, no watermarks',
            ]}
            tool={<ScreenRecorderClient />}
        >
            {/* SEO Content */}
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-12 sm:px-8">
                    <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-gray-600">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Browser limits</h2>
                        <p>Mobile browsers and some older browsers cannot record the screen.</p>
                        <p>
                            System audio depends on your browser and the source you share, and recording continues
                            without it.
                        </p>
                        <p>If the browser cannot record the format you pick, it saves the other one.</p>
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
