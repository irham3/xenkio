import { Metadata } from 'next';
import { FaceAnonymizer } from '@/features/face-anonymizer/components/face-anonymizer';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Face Anonymizer',
    description:
        'Automatically detect and anonymize faces in photos and videos. Blur or pixelate them in your browser, with nothing uploaded. Free.',
    keywords: [
        'face anonymizer',
        'blur faces online',
        'pixelate faces',
        'face blur tool',
        'blur faces in video',
        'anonymize photo',
        'hide face in photo',
        'face detection blur',
        'privacy photo tool',
        'online face blurring free',
    ],
};

export default function FaceAnonymizerPage() {
    return (
        <ToolPage
            slug="face-anonymizer"
            name="Face Anonymizer"
            category="MultimediaApplication"
            description="Automatically detect and anonymize faces in photos and videos with blur or pixelate. Free, and your files stay on your device."
            features={[
                'Automatic face detection',
                'Blur effect with adjustable intensity',
                'Pixelate effect with adjustable block size',
                'Apply to all or selected faces',
                '100% client-side — no server upload',
                'Full-resolution PNG download',
                'Video: faces tracked between frames, sound kept, MP4 download',
            ]}
            tool={<FaceAnonymizer />}
        >
            <GuideSection title="Check before publishing">
                <p>
                    A YuNet detector scans the photo in tiles to find small and turned faces. It can still miss one, so
                    drag over any face left uncovered.
                </p>
            </GuideSection>
            <GuideSection title="Videos">
                <p>
                    Every face the detector finds is covered, and the cover holds through short misses. The result is an
                    MP4 with the sound kept and the file&apos;s metadata tags removed. Voices stay as they were, so mind
                    what is said.
                </p>
            </GuideSection>
            <GuideSection title="Blur or pixelate">
                <p>
                    Blur looks softer, while pixelate reads as clearly censored. A low intensity can leave a face
                    recognizable.
                </p>
            </GuideSection>
        </ToolPage>
    );
}
