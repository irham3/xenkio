import { Metadata } from 'next';
import { PhotoCompositor } from '@/features/photo-compositor/components/photo-compositor';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Put a person or object from one photo onto another. The cut-out, colour matching and shadow happen on your device, with no upload.';

export const metadata: Metadata = {
    title: 'Photo Compositor: Put a Person or Object on Another Photo',
    description: DESCRIPTION,
    keywords: [
        'combine two photos',
        'put person in another photo',
        'add person to photo',
        'cut and paste photo',
        'photo montage',
        'change photo background',
        'gabung foto',
        'tempel orang ke foto',
    ],
};

export default function PhotoCompositorPage() {
    return (
        <ToolPage
            slug="photo-compositor"
            name="Photo Compositor"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Cuts out the subject with a model on your device',
                'Drag, resize, turn and flip it on the new photo',
                'Matches its colours and light to the background',
                'Soft edge and contact shadow',
                'PNG or JPEG at the background photo’s full size',
            ]}
            tool={<PhotoCompositor />}
        >
            <ToolGuide
                title="How does the Photo Compositor work?"
                summary="Photo Compositor takes two pictures. It cuts the person or object out of the first with the same model as AI Background Remover, places it on the second, shifts its colours toward the new scene and adds a soft contact shadow. You position it, then download the result at the background photo's size."
                questions={[
                    {
                        question: 'Are my photos uploaded?',
                        answer: 'No. Both photos stay on your device. Only the cutout model is downloaded, when you press Download, and after that the tool also works offline.',
                    },
                    {
                        question: 'How do I make it look natural?',
                        answer: 'Pick a background with light from a similar direction, set the size so the subject matches people or objects nearby, and stand it on the ground with its feet near the bottom of the frame. Raise Match colours when the subject looks too bright or too warm for the scene, and lower it when the colours start to look washed out.',
                    },
                    {
                        question: 'Which models are used, and under what licenses?',
                        answer: 'The cut-out uses the same models as AI Background Remover: Standard is ormbg by schirrmacher (Apache-2.0) and High detail is BiRefNet lite by ZhengPeng7 (MIT). Colour matching and the shadow are plain image processing with no model.',
                    },
                    {
                        question: 'Is there a size limit?',
                        answer: 'The result is as large as the background photo, up to about 16.7 megapixels, the most some browsers can draw at once. A larger background is scaled down to that and the tool says so next to the Download button.',
                    },
                ]}
            />
        </ToolPage>
    );
}
