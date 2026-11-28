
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
                summary="Image Crop & Rotate takes one PNG, JPG or WebP file, lets you draw or ratio-lock a crop box, zoom, rotate and straighten, then downloads the selection in the source format."
                questions={[
                    {
                        question: 'Does rotating an image add a background?',
                        answer: 'The -90° and +90° buttons turn the whole image and reset the crop box. Straighten, from -45 to 45 degrees, can leave empty corners: white in JPG, transparent in PNG and WebP.',
                    },
                ]}
            />
        </>
    );
}
