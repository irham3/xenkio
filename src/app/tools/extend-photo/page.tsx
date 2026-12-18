import { Metadata } from 'next';
import { ExtendPhoto } from '@/features/extend-photo/components/extend-photo';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Turn a photo into a square, a 9:16 story or a 16:9 banner without cropping: an AI model on your device draws the missing background. No upload.';

export const metadata: Metadata = {
    title: 'AI Extend Photo: Expand an Image to Any Aspect Ratio',
    description: DESCRIPTION,
    keywords: [
        'extend photo',
        'expand image',
        'ai image extender',
        'outpainting',
        'uncrop photo',
        'change aspect ratio without cropping',
        'extend background',
        'perluas foto',
        'perlebar foto',
    ],
};

export default function ExtendPhotoPage() {
    return (
        <ToolPage
            slug="extend-photo"
            name="AI Extend Photo"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Ready shapes: 1:1, 4:5, 9:16, 16:9, 3:2, 2:3, 4:3, 3:4 and 21:9, or a custom amount per side',
                'Place the picture at the start, the middle or the end of the new frame',
                'MI-GAN model, a 14 MB download shared with the AI Object Eraser',
                'Standard or Detailed working size: speed or a sharper new area',
                'The original pixels stay as they are, with a soft seam into the new area',
                'Large changes get a soft background past the drawn area, then a before and after view',
                'Save PNG, JPEG or WebP',
                'Images never leave your device',
            ]}
            tool={<ExtendPhoto />}
        >
            <ToolGuide
                title="How does AI Extend Photo work?"
                summary="AI Extend Photo gives a picture more room on its sides, for example to turn a landscape photo into a 9:16 story or a portrait into a 16:9 banner, without cropping anything away. An inpainting model running in your browser draws the new area so that it continues the edges of the photo. It fills the frame one square at a time, each square half photo and half new, so every part has real picture to continue from. Nothing is uploaded."
                questions={[
                    {
                        question: 'What does it do well, and what not?',
                        answer: 'It is good at continuing backgrounds: sky, sea, grass, sand, walls, floors, foliage and plain studio backdrops. It cannot invent the rest of a person, a face, text or a complex object cut off at the edge; those come out smeared or repeated. Small extensions look best. For a large one, such as a landscape photo turned into a 9:16 story, the model draws new scenery until the picture is about half again as large, and the rest of the frame becomes a soft blurred background made from the photo. Scenery invented that far from the photo looks smeared, so it is not drawn.',
                    },
                    {
                        question: 'Which model does it use, and what is Detail?',
                        answer: 'It uses MI-GAN, the Quick model of the AI Object Eraser, so one download serves both and then works offline. Standard draws the new area at about 1,000 pixels on the long side and takes seconds on a graphics card. Detailed works at about 2,000 pixels: the new area is sharper and takes about four times as long. It first sketches the whole new frame at a small size, so the far edges stay consistent, then draws the detail around that sketch. LaMa, the eraser’s Best model, was tested here and left out, because it paints grey or streaked bands where the new area reaches the edge of the frame.',
                    },
                    {
                        question: 'Why is the new area softer than my photo?',
                        answer: 'The model draws at a working size (about 1,000 pixels on the long side, or 2,000 with Detailed), which is then enlarged to your photo’s resolution. Your own pixels are kept at full resolution. Choose Detailed, or run the result through the Image Upscaler.',
                    },
                    {
                        question: 'Can I use it on any picture?',
                        answer: 'Use it on pictures you own or have permission to edit. The new area is made up by a model, so do not present an extended picture as an unedited record of what was there, for example in news, evidence or listings, and say it was edited where that matters.',
                    },
                    {
                        question: 'Which licences do the models use?',
                        answer: 'MI-GAN (Picsart AI Research) is MIT licensed, which allows commercial use; its weights were stored at half precision for this site, and its licence is served next to the file. It is listed on the credits page.',
                    },
                ]}
            />
        </ToolPage>
    );
}
