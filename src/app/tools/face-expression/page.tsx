import { Metadata } from 'next';
import { FaceExpression } from '@/features/face-expression/components/face-expression';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Change the expression in a photo: a wider smile, eyes a little more open or larger, raised brows. Free, in your browser, no upload.';

export const metadata: Metadata = {
    title: 'Face Expression Editor: Add a Smile, Open the Eyes in a Photo',
    description: DESCRIPTION,
    keywords: [
        'face expression editor',
        'add smile to photo',
        'make eyes bigger in photo',
        'open eyes in photo',
        'raise eyebrows photo',
        'edit expression online',
        'ubah ekspresi wajah di foto',
        'bikin senyum di foto',
    ],
};

export default function FaceExpressionPage() {
    return (
        <ToolPage
            slug="face-expression"
            name="Face Expression Editor"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Sliders for smile, eye opening, eye size and brows',
                'Finds 478 points on each face, so tilted faces move the right way',
                'Change every face in a group photo, or one at a time',
                'Live before and after view',
                'Full resolution, up to 40 megapixels. Save JPEG, PNG or WebP',
                'Photos never leave your device',
            ]}
            tool={<FaceExpression />}
        >
            <ToolGuide
                title="How does the face expression editor work?"
                summary="A face model from MediaPipe finds 478 points on each face: the corners of the mouth, the eyelids, the brows and the edge of the face. Each slider moves some of those points, and the skin around them follows smoothly, while the nose and the edge of the face hold still. Nothing is drawn by AI, the pixels that are already there are moved. The model downloads once, about 19 MB, and everything runs in your browser."
                questions={[
                    {
                        question: 'Can it open eyes that are closed?',
                        answer: 'No. A closed eye has no iris in the picture to move, so stretching the lid only makes it look odd. For a group photo where someone blinked, use Fix Closed Eyes: it takes the open eyes from another shot of the same moment.',
                    },
                    {
                        question: 'Why does a big change look strange?',
                        answer: 'The editor moves pixels that are already there. A smile made from a closed mouth cannot show teeth, and lifting the corners a long way stretches the skin. Small steps, up to about half of each slider, look the most natural.',
                    },
                    {
                        question: 'Which faces does it change?',
                        answer: 'Every face it finds, unless you pick one. Faces are numbered from the largest. Faces that are small, turned far to the side or partly covered may not be found.',
                    },
                    {
                        question: 'Is my photo uploaded?',
                        answer: 'No. The face model and the editing run in your browser. The photo is never sent anywhere.',
                    },
                ]}
            />
        </ToolPage>
    );
}
