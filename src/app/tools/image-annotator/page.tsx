import { Metadata } from 'next';
import ImageAnnotatorClient from './client';

export const metadata: Metadata = {
    title: 'Image Annotator | Free Online Image Markup Tool',
    description:
        'Annotate images directly in your browser with arrows, shapes, text, and freehand drawing. Upload or paste an image and download the annotated result.',
    keywords: [
        'image annotator',
        'annotate image',
        'image markup',
        'draw on image',
        'add arrows to image',
        'image editor online',
        'photo annotation',
        'add text to image',
    ],
    openGraph: {
        title: 'Image Annotator | Free Online Image Markup Tool',
        description:
            'Add arrows, shapes, and text to images in seconds. Works entirely in your browser — zero uploads.',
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
    },
};

export default function ImageAnnotatorPage() {
    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <ImageAnnotatorClient />
        </div>
    );
}
