import { Metadata } from 'next';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import EditPdfClient from './client';

export const metadata: Metadata = {
    title: 'Edit PDF Text Online Free, Scans Too (OCR)',
    description:
        'Change text already in a PDF, scans too with OCR. Fill forms, redact, sign, add notes, crop and reorder pages. Nothing is uploaded.',
    keywords: [
        'edit pdf',
        'pdf editor',
        'add text to pdf',
        'highlight pdf',
        'reorder pdf pages',
        'free online pdf editor',
        'edit pdf text',
        'ocr pdf',
        'edit scanned pdf',
    ],
};

export default function EditPdfPage() {
    return (
        <ToolPage
            slug="edit-pdf"
            name="Edit PDF"
            category="BusinessApplication"
            description={
                'Edit text that is already in a PDF, including text inside scans found with OCR. Fill forms, redact, sign, draw, and rotate or rearrange pages in your browser.'
            }
            features={[
                'Add text',
                'Fonts, sizes and styles',
                'Erase the original text',
                'Edit existing text',
                'Find text in pictures and scans (OCR)',
                'Add images',
                'Highlight, underline and strike through text',
                'Sticky note comments',
                'Fill in form fields',
                'Find text in the PDF',
                'Redact text and areas',
                'Crop pages',
                'Page numbers',
                'Watermark',
                'Signature',
                'Links to web addresses and pages',
                'Password protect the saved file',
                'Rectangles, ellipses, lines and arrows',
                'Freehand drawing',
                'Rotate pages',
                'Reorder pages',
                'Delete pages',
                'Add blank pages',
                'Insert pages from another PDF',
                'Undo and redo',
                'Full screen editing',
            ]}
            tool={<EditPdfClient />}
        >
            <GuideSection title="What it can and cannot change">
                <p>
                    You can add new text, images and shapes on top of a page, and change a line of text that is already
                    there. A changed line is drawn over the old one. Turn on &ldquo;Erase the original&rdquo; to remove
                    the old text from the file; the pages with changes are then saved as pictures. Text inside a picture
                    or scan can be found with &ldquo;Find text in pictures&rdquo; and changed the same way. That one
                    step needs language data, which you download with a button; the file itself is never uploaded.
                </p>
                <p>
                    A box placed over something hides it from view only, unless &ldquo;Erase the original&rdquo; is on.
                    Check the downloaded file before you share it.
                </p>
            </GuideSection>
        </ToolPage>
    );
}
