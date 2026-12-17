import { Metadata } from 'next';
import { MoveObject } from '@/features/move-object/components/move-object';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Click an object in a photo, drag it to a new spot or resize it, and an AI model on your device fills the gap it leaves. No upload.';

export const metadata: Metadata = {
    title: 'AI Move Object: Reposition or Resize Things in a Photo',
    description: DESCRIPTION,
    keywords: [
        'move object in photo',
        'reposition object in image',
        'resize object in photo',
        'duplicate object in photo',
        'object mover',
        'pindahkan objek di foto',
        'geser objek foto',
    ],
};

export default function MoveObjectPage() {
    return (
        <ToolPage
            slug="move-object"
            name="AI Move Object"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Click to select an object with Segment Anything; add or leave out parts with more clicks',
                'Drag it, nudge it with the arrow keys, and resize it from 50% to 200%',
                'The gap is filled with LaMa or MI-GAN, the AI Object Eraser’s models',
                'Or keep the original and add a copy',
                'The object and the rest of the photo keep their full resolution',
                'Compare before and after, then save PNG, JPEG or WebP',
                'Photos never leave your device',
            ]}
            tool={<MoveObject />}
        >
            <ToolGuide
                title="How does AI Move Object work?"
                summary="AI Move Object lifts one thing out of a photo and puts it somewhere else. A Segment Anything model finds the object you click, the cut-out follows your pointer, and an inpainting model fills the place it came from with the scene around it. Every step runs in your browser, so the photo is never uploaded."
                questions={[
                    {
                        question: 'What works well, and what does not?',
                        answer: 'It works best for a clearly separated object on a plain or repeating background: a person on a beach, a cup on a table, a boat on water. The filled gap is invented from what surrounds it, so busy scenes, text and straight lines behind the object can come out soft or bent. The object’s shadow and reflection are not part of the selection and stay where they were; open the result in the AI Object Eraser to brush them away. Lighting and perspective are not adjusted, so a moved object can look pasted in if the light differs a lot.',
                    },
                    {
                        question: 'Which models does it use?',
                        answer: 'Selection uses Segment Anything: SlimSAM (light, about 20 MB) or SAM ViT-B (finer edges, a larger download), the same files as Click to Cut. The gap is filled by LaMa (Best, about 88 MB, rebuilds texture and lines more convincingly, a few seconds) or MI-GAN (Quick, about 14 MB, fast, softer on busy backgrounds), the same files as the AI Object Eraser. Each model is downloaded once after you confirm, then works offline. The model looks at the area around the gap at up to about 1,000 pixels, and only the gap is replaced, so the rest of the photo keeps its full resolution.',
                    },
                    {
                        question: 'Is it fair to use?',
                        answer: 'Edit only photos you took or have permission to change. Moving people or things changes what a photo shows, so do not present an edited photo as unedited where that matters, such as news, evidence, insurance claims, listings or documents, and do not use it to mislead about a person.',
                    },
                    {
                        question: 'Which licences apply?',
                        answer: 'Segment Anything is Apache-2.0 (Meta AI); the SlimSAM and SAM ViT-B files are the Transformers.js conversions. LaMa is Apache-2.0, in the ONNX export published by OpenCV. MI-GAN is MIT (Picsart AI Research), converted to 16-bit; its licence file is served with the model. All are listed on the credits page.',
                    },
                ]}
            />
        </ToolPage>
    );
}
