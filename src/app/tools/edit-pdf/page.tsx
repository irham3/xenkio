import { Metadata } from 'next';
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
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Edit PDF',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Any',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description:
            'Edit text that is already in a PDF, including text inside scans found with OCR. Fill forms, redact, sign, draw, and rotate or rearrange pages in your browser.',
        featureList: [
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
        ],
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <EditPdfClient />

            <section className="mt-12 space-y-3 border-t border-dashed border-gray-300 pt-10 [&>*]:max-w-2xl">
                <h2 className="text-xl font-semibold tracking-tight text-ink">What it can and cannot change</h2>
                <p className="text-sm leading-relaxed text-gray-600">
                    You can add new text, images and shapes on top of a page, and change a line of text that is already
                    there. A changed line is drawn over the old one. Turn on &ldquo;Erase the original&rdquo; to remove
                    the old text from the file; the pages with changes are then saved as pictures. Text inside a picture
                    or scan can be found with &ldquo;Find text in pictures&rdquo; and changed the same way. That one
                    step downloads language data the first time you use a language; the file itself is never uploaded.
                </p>
                <p className="text-sm leading-relaxed text-gray-600">
                    A box placed over something hides it from view only, unless &ldquo;Erase the original&rdquo; is on.
                    Check the downloaded file before you share it.
                </p>
            </section>
        </div>
    );
}
