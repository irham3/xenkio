import { Metadata } from 'next';
import { FaceAnonymizer } from '@/features/face-anonymizer/components/face-anonymizer';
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
            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto grid w-full max-w-[74rem] gap-8 px-4 text-sm leading-relaxed text-gray-600 sm:px-8 md:grid-cols-2">
                    <div className="space-y-3">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Check before publishing</h2>
                        <p>
                            A YuNet detector scans the photo in tiles to find small and turned faces. It can still miss
                            one, so drag over any face left uncovered.
                        </p>
                    </div>
                    <div className="space-y-3">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Videos</h2>
                        <p>
                            Every face the detector finds is covered, and the cover holds through short misses. The
                            result is an MP4 with the sound kept and the file&apos;s metadata tags removed. Voices stay
                            as they were, so mind what is said.
                        </p>
                    </div>
                    <div className="space-y-3">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Blur or pixelate</h2>
                        <p>
                            Blur looks softer, while pixelate reads as clearly censored. A low intensity can leave a
                            face recognizable.
                        </p>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
