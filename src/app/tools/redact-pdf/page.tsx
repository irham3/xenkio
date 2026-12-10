import type { Metadata } from 'next';
import RedactPdfTool from '@/features/redact-pdf/components/redact-pdf-tool';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Redact PDF Free - Remove Private Text for Real',
    description:
        'Black out names, emails, phone numbers, card numbers, NIK and NPWP in a PDF. The text under each box is cut from the file and checked. Runs in your browser.',
    keywords: [
        'redact pdf',
        'pdf redaction tool',
        'black out text in pdf',
        'remove personal data from pdf',
        'redact pdf free',
        'sensor data pribadi pdf',
        'hapus teks pdf',
    ],
};

export default function RedactPdfPage() {
    return (
        <ToolPage
            slug="redact-pdf"
            name="Redact PDF"
            category="UtilitiesApplication"
            features={[
                'Draw boxes by hand or find text on every page',
                'Finds emails, phone numbers, card numbers, IBANs, NIK, NPWP, dates and web addresses',
                'Reads scanned pages with OCR so search can see them',
                'Cuts the text, pictures and drawings under each box out of the file',
                'Keeps the rest of the page as selectable text, or turns it into a picture',
                'Checks the finished file for every redacted word',
                'Removes metadata, bookmarks, attachments and scripts, and lists what it removed',
                'Runs in your browser; the PDF is not uploaded',
            ]}
            tool={<RedactPdfTool />}
        >
            <ToolGuide
                title="How does Redact PDF remove text?"
                summary="Redact PDF cuts the text, pictures and drawings under each box out of the page, then rewrites the file without its metadata, bookmarks, attachments or scripts. The finished file is opened again and searched for every redacted word before you share it."
                questions={[
                    {
                        question: 'Is a black box on a PDF enough?',
                        answer: 'No. A box drawn in most editors sits on top of the text, which can still be copied, searched or read by removing the box. This tool removes the text under the box, so there is nothing left to copy.',
                    },
                    {
                        question: 'What happens to the pages I redact?',
                        answer: 'With Remove text they keep their other text and their web, email and in-file links, and only what is under a box is cut out. With Flatten pages they become pictures at 150, 200 or 300 dpi, so nothing on them can be selected.',
                    },
                    {
                        question: 'Can it find text in a scanned PDF?',
                        answer: 'Yes. Pages without a text layer can be read with OCR first. You download the language data with a button; after that the reading runs on your device.',
                    },
                    {
                        question: 'Is my PDF uploaded?',
                        answer: 'No. Opening, searching, OCR and building the redacted file all happen in your browser.',
                    },
                    {
                        question: 'Can I redact a password protected PDF?',
                        answer: 'Not directly. Remove the password with Unlock PDF first, then open the unlocked copy here.',
                    },
                ]}
            />
        </ToolPage>
    );
}
