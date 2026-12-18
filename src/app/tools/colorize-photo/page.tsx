import { Metadata } from 'next';
import { ColorizePhoto } from '@/features/colorize-photo/components/colorize-photo';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Colorize a black and white photo: an AI model guesses the colours on your device and keeps every detail of the original. No upload.';

export const metadata: Metadata = {
    title: 'AI Photo Colorizer: Colorize Black and White Photos',
    description: DESCRIPTION,
    keywords: [
        'colorize photo',
        'colorize black and white photo',
        'colourise photo',
        'add color to old photo',
        'black and white to color',
        'restore old photo colour',
        'ai photo colorizer',
        'warnai foto hitam putih',
        'mewarnai foto lama',
    ],
};

export default function ColorizePhotoPage() {
    return (
        <ToolPage
            slug="colorize-photo"
            name="AI Photo Colorizer"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Adds natural colour to black and white and sepia photos',
                'Three DDColor models: Quick (123 MB), Natural and Artistic (470 MB each), each saved for offline use',
                'Run more than one model and pick the version you like best',
                'Full resolution: the colour is guessed on a small copy, and every bit of detail comes from your original',
                'Colour strength slider, from faded print to bold',
                'Runs on the graphics card with WebGPU, or on the processor where it is missing',
                'Before and after slider. Save PNG, JPEG or WebP',
                'Images never leave your device',
            ]}
            tool={<ColorizePhoto />}
        >
            <ToolGuide
                title="How does AI Photo Colorizer work?"
                summary="AI Photo Colorizer gives an old black and white photo believable colour. The picture is split into lightness and colour, the way the Lab colour space describes it. A copy shrunk to 512 × 512 pixels goes through DDColor, a network that guesses the colour of each area: sky, skin, brick, leaves. That colour is stretched back over your full-size photo, whose lightness is left exactly as it was, so no detail is lost. The model runs in your browser and nothing is uploaded."
                questions={[
                    {
                        question: 'Are the colours real?',
                        answer: 'No. The model has never seen the scene. It learned from over a million colour photos which colours usually go with which shapes and textures, and it paints the most likely ones. Skies, skin, grass and wood usually look right. Clothes, cars, signs and flags can come out in a colour they never had. Do not present a coloured photo as a historical record, say it was coloured when you share it, and keep the original.',
                    },
                    {
                        question: 'Which model should I choose?',
                        answer: 'Quick is DDColor-T, a 123 MB download that takes a fraction of a second on a recent graphics card. Natural and Artistic are both DDColor-L, 470 MB each and about twice as slow. Natural gives even, true-to-life colours. Artistic was trained on more images, many of them paintings and drawings: it is the best pick for comics, book illustrations and skies, and the least likely to tint a plain background. Each model guesses differently: run more than one on the same picture and pick the version you like. Every model is saved for offline use after one download.',
                    },
                    {
                        question: 'Does it lose detail on a large scan?',
                        answer: 'No. Only the colour comes from the model, and colour changes slowly across a picture, so a 512 pixel guess is enough. The lightness, which carries all the edges, grain and text, is taken from your original at full size. Pictures up to 40 megapixels work.',
                    },
                    {
                        question: 'What does the colour strength slider do?',
                        answer: 'It scales the colour without running the model again. At 0% you get the grey picture back; below 100% the colours fade like an old print; above 100% they get bolder, up to 150%. At 100% the colour is already toned down from what the model guessed, which is often too bold: dark areas such as black clothes and hair stay close to neutral instead of turning purple or blue.',
                    },
                    {
                        question: 'Can I use it on a colour photo?',
                        answer: 'Yes. Only the lightness is read, so the existing colours are replaced with new guesses. That can revive a badly faded colour print, but on a good colour photo the result is usually worse than the original.',
                    },
                    {
                        question: 'Which licence does the model use?',
                        answer: 'DDColor (Kang and others, ICCV 2023) is released under the Apache 2.0 licence, code and weights, which allows commercial use. The models were trained on ImageNet. The published weights were converted to ONNX for this site, with the normalisation kept at full precision because a fully 16-bit graph gives wrong colours on WebGPU. The licence text is served at /models/colorize-photo/LICENSE-DDColor.txt and the model is listed on the credits page.',
                    },
                ]}
            />
        </ToolPage>
    );
}
