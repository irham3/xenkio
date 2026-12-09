import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { WatermarkTool } from '@/features/watermark-pdf';

export const metadata: Metadata = {
    title: 'Watermark PDF Free - Text or Logo Watermark',
    description:
        'Add a text or logo watermark to a PDF in your browser. Set size, colour, opacity and angle, once or tiled, over or behind the content. Nothing is uploaded.',
    keywords: [
        'watermark pdf',
        'add watermark to pdf',
        'pdf logo watermark',
        'confidential watermark pdf',
        'draft watermark',
        'tiled watermark pdf',
        'free pdf tools',
    ],
};

export default function WatermarkPdfPage() {
    return (
        <ToolPage
            slug="watermark-pdf"
            name="Watermark PDF"
            category="UtilitiesApplication"
            features={[
                'Text watermark with font, size, colour, opacity and angle',
                'Image watermark from a PNG or JPG, with transparency kept',
                'Place it once in one of nine spots, or tile it across the page',
                'Put it over the content or behind it',
                'Choose which pages get the watermark',
                'Several PDFs at once, downloaded as one ZIP',
                'Runs in your browser, files are never uploaded',
            ]}
            tool={<WatermarkTool />}
        >
            <ToolGuide
                title="How do I watermark a PDF?"
                summary="Add your PDFs, type the watermark text or choose a logo, and adjust it while the preview shows the first page. Text watermarks are real text in the PDF, so they stay sharp at any zoom. Everything runs on your device."
                questions={[
                    {
                        question: 'Should the watermark go over or behind the content?',
                        answer: 'Over is always visible. Behind keeps text easy to read, but scanned pages and pages with a filled background cover it, so check the preview before you download.',
                    },
                    {
                        question: 'Can someone remove the watermark?',
                        answer: 'A watermark marks a document; it does not lock it. Someone with a PDF editor can remove it. To stop editing, protect the file with a password as well.',
                    },
                    {
                        question: 'Which images work?',
                        answer: 'PNG and JPG. A PNG with a transparent background keeps the transparency. Lower the opacity so the page underneath stays readable.',
                    },
                    {
                        question: 'Can I use other alphabets in a text watermark?',
                        answer: 'Not yet. Text uses the standard PDF fonts, which cover Latin letters with accents and common symbols. For other scripts, save the text as a PNG and use it as an image watermark.',
                    },
                ]}
            />
        </ToolPage>
    );
}
