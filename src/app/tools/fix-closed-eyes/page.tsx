import { Metadata } from 'next';
import { FixClosedEyes } from '@/features/fix-closed-eyes/components/fix-closed-eyes';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Fix closed eyes in a group photo: take open eyes, a smile or a whole face from another shot of the same people. Free, in your browser, no upload.';

export const metadata: Metadata = {
    title: 'Fix Closed Eyes in a Photo: Swap in Open Eyes From Another Shot',
    description: DESCRIPTION,
    keywords: [
        'fix closed eyes in photo',
        'open closed eyes',
        'blink fix',
        'best face',
        'swap face group photo',
        'swap smile from another photo',
        'perbaiki mata tertutup di foto',
        'mata merem di foto',
    ],
};

export default function FixClosedEyesPage() {
    return (
        <ToolPage
            slug="fix-closed-eyes"
            name="Fix Closed Eyes"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Finds faces with closed eyes and suggests open eyes from another shot',
                'Take the eyes, the mouth or the whole face',
                'Faces are lined up on 478 points and matched to the light of the photo',
                'Works on group photos, one face at a time',
                'Full resolution, up to 40 megapixels. Save JPEG, PNG or WebP',
                'Photos never leave your device',
            ]}
            tool={<FixClosedEyes />}
        >
            <ToolGuide
                title="How does fixing closed eyes work?"
                summary="Choose the photo you want to keep and add one or more other shots of the same people, such as a burst or a photo taken a second later. A MediaPipe face model finds 478 points on every face. Faces with closed eyes are marked, and the same person's open eyes from another shot are picked for you. The chosen part is lined up on the face points, its brightness is matched to the photo and it is blended in at a soft edge. The model downloads once, about 19 MB, and everything runs in your browser."
                questions={[
                    {
                        question: 'Can it open the eyes with only one photo?',
                        answer: 'No. Open eyes are taken from another photo of the same person, because a closed eye has no iris in the picture to show. The other photo does not have to be from the same moment, but the closer the angle and light, the better the result.',
                    },
                    {
                        question: 'What if it picks the wrong person?',
                        answer: 'Faces in the same place in the frame are offered first, since burst shots line up. Every face from the other shots is listed under each face, so you can pick the right one by hand, or choose Keep to leave a face as it is.',
                    },
                    {
                        question: 'When should I take the whole face?',
                        answer: 'When the person moved their head or their whole expression is better in the other shot. Eyes or mouth alone blend in more easily when the head is in nearly the same place.',
                    },
                    {
                        question: 'Is my photo uploaded?',
                        answer: 'No. The face model and the blending run in your browser. Your photos are never sent anywhere.',
                    },
                ]}
            />
        </ToolPage>
    );
}
