
import { Metadata } from 'next';
import ImageCropperClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';



export const metadata: Metadata = {
    title: 'Image Crop & Rotate | Free Online Photo Tool',
    description: 'Crop and rotate JPG, PNG or WebP images online with a free-form crop box, aspect ratio presets, zoom and rotation controls.',
    keywords: ['image crop', 'image rotate', 'crop image', 'rotate image', 'photo editor', 'crop jpg', 'crop png'],
};

export default function ImageCropperPage() {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Image Crop & Rotate',
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description: 'Crop and rotate PNG, JPG and WebP images in the browser with aspect ratio presets.',
      featureList: [
        'Free and preset aspect ratios',
        'Zoom from 0.1x to 3x',
        'Quarter turn buttons and a straighten slider',
        'Live crop preview',
        'Download in the source format',
      ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
                <ImageCropperClient />
            </div>
            <ToolGuide
                title="How do you crop and rotate an image here?"
                summary="Image Crop & Rotate opens a single PNG, JPG or WebP file, lets you draw a crop box freely or lock it to a preset ratio, and adds zoom, quarter turns and a straighten slider. The selected area downloads in the source format at the pixel size shown under the preview."
                steps={[
                    'Drop an image or press Select Image.',
                    'Choose an Aspect Ratio, or keep Free / Custom and drag the crop box.',
                    'Turn the image with -90° or +90°, then set Zoom and Straighten and adjust the crop box.',
                    'Check the Preview, then press Download Crop.',
                ]}
                questions={[
                    {
                        question: 'Which aspect ratio presets are included?',
                        answer: 'The list offers 1:1, 4:5 and 1.91:1 for Instagram, 16:9, 4:3, 9:16, 3:4 and a 2:1 Twitter header, plus Free / Custom for any shape. Presets set the shape of the crop box only; the output size depends on how many source pixels you select.',
                    },
                    {
                        question: 'Does rotating an image add a background?',
                        answer: 'The -90° and +90° buttons turn the whole image, swapping width and height, and reset the crop box. The Straighten slider, from -45 to 45 degrees, tilts the picture inside its frame, which can leave empty corners: white in JPG, transparent in PNG and WebP.',
                    },
                ]}
            />
        </>
    );
}
