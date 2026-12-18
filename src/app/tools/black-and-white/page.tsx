import { Metadata } from 'next';
import { BlackAndWhite } from '@/features/black-and-white/components/black-and-white';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Turn a colour photo black and white, with film-style colour filters, contrast and a sepia tone. Free, in your browser, no upload.';

export const metadata: Metadata = {
    title: 'Black and White Photo Converter: Make a Photo Black and White',
    description: DESCRIPTION,
    keywords: [
        'black and white photo',
        'convert photo to black and white',
        'grayscale image',
        'greyscale converter',
        'monochrome photo',
        'sepia photo',
        'foto hitam putih',
        'ubah foto jadi hitam putih',
    ],
};

export default function BlackAndWhitePage() {
    return (
        <ToolPage
            slug="black-and-white"
            name="Black and White Photo"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Grey levels that match how bright each colour looks, worked out in linear light',
                'Six filters, from natural to the red, orange, yellow, green and blue lens filters of film photography',
                'Contrast slider and a neutral, warm sepia or cool tone',
                'Live before and after view',
                'Full resolution, up to 40 megapixels. Save PNG, JPEG or WebP',
                'Images never leave your device',
            ]}
            tool={<BlackAndWhite />}
        >
            <ToolGuide
                title="How does the black and white converter work?"
                summary="Each pixel's red, green and blue are mixed into one grey level. The mix is done in linear light, the way a camera sensor counts light, and turned back into ordinary sRGB values at the end, so mid tones keep their real brightness. The filter you choose sets how much each colour counts. Everything runs in your browser and nothing is uploaded."
                questions={[
                    {
                        question: 'What do the colour filters do?',
                        answer: 'They copy the glass filters people screwed onto a lens when shooting black and white film. A filter lets its own colour through and holds the opposite back, so things of that colour come out lighter and things of the opposite colour darker. A red filter turns a blue sky almost black and makes skin smooth and light. Yellow darkens the sky a little, which is why it was the everyday choice. Green brightens leaves and grass, and blue adds haze and darkens skin.',
                    },
                    {
                        question: 'Why not just remove the colour?',
                        answer: 'Dropping the saturation, or taking the average of red, green and blue, treats every colour as equally bright. Pure blue then looks as light as pure green, though to the eye it is far darker, and a red flower on green leaves can vanish into one grey. The Natural filter weighs the colours the way the eye does, and the other filters let you pull two colours apart when they land on the same grey.',
                    },
                    {
                        question: 'What does the tone setting do?',
                        answer: 'Neutral gives pure grey. Warm sepia tints the mid tones brown, like an old toned print, and Cool gives them a slight blue, like a selenium-toned print. Black and white stay pure in all three, so the tint never muddies the shadows or highlights.',
                    },
                    {
                        question: 'Is the full resolution kept?',
                        answer: 'Yes. The preview is drawn on a smaller copy so the sliders stay smooth, and the download is made from your original at full size, up to 40 megapixels. Transparent areas in a PNG or WebP stay transparent.',
                    },
                    {
                        question: 'Can I add colour back later?',
                        answer: 'Not from this file: the colour is gone once it is saved as black and white. Keep your original. To colour an old black and white photo, AI Photo Colorizer guesses believable colours on your device.',
                    },
                ]}
            />
        </ToolPage>
    );
}
