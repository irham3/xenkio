import { Metadata } from 'next';
import ImageAnnotatorClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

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
};

export default function ImageAnnotatorPage() {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Image Annotator',
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description: 'Add arrows, shapes, text, freehand drawing and pixelated censor boxes to an image in the browser.',
      featureList: [
        'Arrow, rectangle, ellipse, line, text and freehand tools',
        'Pixelate censor tool',
        'Paste images from the clipboard',
        'Undo and redo',
        'PNG download',
      ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
                <ImageAnnotatorClient />
            </div>
            <ToolGuide
                title="What can you mark up with the Image Annotator?"
                summary="Image Annotator opens a picture from your device or clipboard and lets you add arrows, rectangles, ellipses, lines, text, freehand strokes and pixelated censor boxes on top of it. The finished image downloads as a PNG at the original pixel dimensions, and the editing happens in your browser."
                steps={[
                    'Drop an image, press Select Image, or paste a screenshot with Ctrl+V.',
                    'Pick a tool, then set Color, Stroke, Font Size or Fill Shape.',
                    'Draw on the canvas, and use Select / Pan to move a mark or press Delete to remove it.',
                    'Press Download to save the annotated PNG.',
                ]}
                questions={[
                    {
                        question: 'How do I hide private details in a screenshot?',
                        answer: 'The Censor tool pixelates the area you drag over, using blocks of at least 10 pixels. For passwords or other text that must stay unreadable, a solid cover is safer: draw a rectangle with Fill Shape on and Fill Opacity at 100 percent before downloading.',
                    },
                    {
                        question: 'Which keyboard shortcuts work?',
                        answer: 'Ctrl+V pastes an image, Ctrl+Z undoes, and Ctrl+Shift+Z or Ctrl+Y redoes. On a Mac the Command key works in place of Ctrl for undo and redo. With Select / Pan active, Delete or Backspace removes the selected annotation.',
                    },
                ]}
            />
        </>
    );
}
