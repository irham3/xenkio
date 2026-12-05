import { Metadata } from 'next';
import ImageAnnotator from '@/features/image-annotator/components/image-annotator';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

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
    return (
        <ToolPage
            slug="image-annotator"
            name="Image Annotator"
            category="MultimediaApplication"
            description="Add arrows, shapes, text, freehand drawing and pixelated censor boxes to an image in the browser."
            features={[
                'Arrow, rectangle, ellipse, line, text and freehand tools',
                'Pixelate censor tool',
                'Paste images from the clipboard',
                'Undo and redo',
                'PNG download',
            ]}
            tool={<ImageAnnotator />}
        >
            <ToolGuide
                title="What can you mark up with the Image Annotator?"
                summary="Image Annotator adds arrows, shapes, text, freehand strokes and pixelated censor boxes to an image from your device or clipboard, then downloads a PNG at original dimensions, edited in your browser."
                questions={[
                    {
                        question: 'How do I hide private details in a screenshot?',
                        answer: 'Censor pixelates in blocks of at least 10 pixels. For passwords or text that must stay unreadable, draw a filled rectangle at 100 percent Fill Opacity.',
                    },
                    {
                        question: 'Which keyboard shortcuts work?',
                        answer: 'Ctrl+V pastes, Ctrl+Z undoes, and Ctrl+Shift+Z or Ctrl+Y redoes; Command also undoes and redoes on Mac. Delete removes a selected annotation.',
                    },
                ]}
            />
        </ToolPage>
    );
}
