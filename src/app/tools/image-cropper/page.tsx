
import { Metadata } from 'next';
import ImageCropperClient from './client';



export const metadata: Metadata = {
    title: 'Image Crop & Rotate | Free Online Photo Tool',
    description: 'Crop and rotate images online with custom aspect ratios, freehand selection, and precise controls. Support for JPG, PNG, WebP.',
    keywords: ['image crop', 'image rotate', 'crop image', 'rotate image', 'photo editor', 'crop jpg', 'crop png'],
    openGraph: {
        title: 'Image Crop & Rotate | Free Online Tool',
        description: 'Crop and rotate images instantly in your browser. Secure, fast, and free.',
        type: 'website',
      images: [
        {
          url: '/og-image.jpg',
          width: 1200,
          height: 630,
          alt: 'Xenkio | Free Browser-Based Tools',
          type: 'image/jpeg',
        },
      ],

    }
};

export default function ImageCropperPage() {
    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <ImageCropperClient />
        </div>
    );
}
