import { Metadata } from 'next';
import { JumpCut } from '@/features/jump-cut/components/jump-cut';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Remove Silences from Video Online | Jump Cut',
    description:
        'Cut the pauses out of a talking video in your browser. See every cut on the waveform, keep the ones you want and save an MP4. Nothing is uploaded.',
    keywords: ['jump cut', 'remove silence from video', 'cut pauses from video', 'auto jump cut online'],
    alternates: { canonical: '/tools/jump-cut' },
};

export default function JumpCutPage() {
    return (
        <ToolPage
            slug="jump-cut"
            name="Jump Cut"
            category="MultimediaApplication"
            description="Find the silent parts of a video, choose which to cut and save the shorter MP4."
            features={[
                'Silence detection',
                'Waveform with each cut',
                'Margin around speech',
                'MP4 export',
                'No upload',
            ]}
            tool={<JumpCut />}
        >
            <GuideSection title="Good to know">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        Silence is judged by loudness alone. Loud background noise or music hides the pauses; raise the
                        threshold or clean the sound first.
                    </li>
                    <li>The video is encoded again, so saving takes a while, longer for large or detailed pictures.</li>
                    <li>The result is an MP4 with H.264 video and AAC sound.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
