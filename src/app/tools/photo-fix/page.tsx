import { Metadata } from 'next';
import { PhotoFix } from '@/features/photo-fix/components/photo-fix';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Sharpen a shaky photo and clean up noise and grain: an AI model runs on your device, tile by tile, so large photos work. No upload.';

export const metadata: Metadata = {
    title: 'AI Photo Fix: Remove Blur and Noise from a Photo',
    description: DESCRIPTION,
    keywords: [
        'deblur photo',
        'unblur image',
        'sharpen blurry photo',
        'fix camera shake',
        'remove noise from photo',
        'denoise image',
        'remove grain',
        'ai photo restoration',
        'perbaiki foto buram',
        'hilangkan noise foto',
    ],
};

export default function PhotoFixPage() {
    return (
        <ToolPage
            slug="photo-fix"
            name="AI Photo Fix"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Sharpen blur from camera shake, or smooth noise and grain, or both in one go',
                'NAFNet models: a 272 MB download for blur and a 124 MB one for noise, each saved for offline use',
                'Runs on the graphics card with WebGPU, or on the processor where it is missing',
                'Photos up to 40 megapixels, cut into overlapping tiles and blended without seams',
                'Before and after slider, and an Amount slider to keep some of the original',
                'Save PNG, JPEG or WebP',
                'Images never leave your device',
            ]}
            tool={<PhotoFix />}
        >
            <ToolGuide
                title="How does AI Photo Fix work?"
                summary="AI Photo Fix takes a photo with camera shake or grain and tries to give it clean edges and calm shadows. Two small restoration networks run in your browser, one for blur and one for noise. The photo is cut into overlapping 256 pixel tiles, each tile goes through the network, and the tiles are blended back together, so a large photo needs no more memory than a small one. Nothing is uploaded."
                questions={[
                    {
                        question: 'What can it fix, and what can it not?',
                        answer: 'Blur works on streaks from a moving camera or subject: the edges come back crisper. It cannot rescue a photo that was out of focus, a very large blur, or text too smeared to read; those come out only slightly better. Noise works on the speckle of low light and high ISO, and it keeps edges, but strong smoothing can make skin and fabric look waxy, which is what the Amount slider is for. Very saturated flat colour, such as a pure red or a green screen, can pick up a faint pattern when the noise fix runs, so check those areas.',
                    },
                    {
                        question: 'Why is the result better in some places than others?',
                        answer: 'The networks were trained on ordinary photos with ordinary camera blur and sensor noise. They have not seen your photo, so they estimate. Sharp, textured areas improve most. Faces, small text and fine patterns are where an estimate can be wrong, so look at those at 100% before you use the result.',
                    },
                    {
                        question: 'Which models does it use, and how big are they?',
                        answer: 'Both are NAFNet. Blur uses the width 64 network trained for motion deblurring (272 MB). Noise uses the width 32 network trained on real camera noise (124 MB), stored at half precision. Smaller blur networks were tried and left out: one produced garbage on many photos and another barely sharpened. A larger noise network exists at 468 MB; it was not tested here. When you choose both fixes, noise is removed first because the blur model would sharpen grain.',
                    },
                    {
                        question: 'Why does the blur fix work on brightness only?',
                        answer: 'The published blur weights produce garbage on strongly saturated colour. So the model is shown only the brightness of the picture, and the change it makes is added back to the original colours. This costs a little sharpness on coloured streaks and removes the failure.',
                    },
                    {
                        question: 'Can it fix faces?',
                        answer: 'It does not rebuild faces. Face restoration models such as GFPGAN and CodeFormer are trained on face sets and licensed for research only, so they are not used here. A blurry face stays blurry, only less streaked.',
                    },
                    {
                        question: 'Can I rely on a fixed photo as evidence?',
                        answer: 'No. The detail the model adds is estimated from patterns it learned, not recovered from the scene. Do not present a fixed photo as an unedited record, for example in news, evidence, insurance or listings, and say it was processed where that matters. Keep the original.',
                    },
                    {
                        question: 'Which licences do the models use?',
                        answer: 'NAFNet (megvii-research) is MIT licensed, code and weights, which allows commercial use. The blur model was trained on the GoPro dataset (CC BY 4.0) and the noise model on SIDD (MIT); neither restricts commercial use. The ONNX files were exported by kurzemnieks (blur), and by litert-community and mlboydaisuke (noise, half precision), all MIT. They are listed on the credits page, and the licence text is served next to the site.',
                    },
                ]}
            />
        </ToolPage>
    );
}
