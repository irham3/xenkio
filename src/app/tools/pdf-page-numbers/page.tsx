import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { PageNumbersTool } from '@/features/pdf-page-numbers';

export const metadata: Metadata = {
    title: 'Add Page Numbers to PDF Free - Headers and Bates',
    description:
        'Add page numbers to a PDF in your browser. Pick the spot, format and start number, skip the cover, add headers, footers and Bates numbers. Nothing is uploaded.',
    keywords: [
        'add page numbers to pdf',
        'number pdf pages',
        'pdf header and footer',
        'bates numbering pdf',
        'add date to pdf',
        'roman numeral page numbers',
        'page x of y pdf',
        'free pdf tools',
    ],
};

export default function PdfPageNumbersPage() {
    return (
        <ToolPage
            slug="pdf-page-numbers"
            name="Add Page Numbers to PDF"
            category="UtilitiesApplication"
            features={[
                'Six positions and seven number formats, including Page 1 of N and roman numerals',
                'Choose the start number and which pages get numbers, for example skip the cover',
                'Header and footer text with the file name and today’s date',
                'Bates numbering with a prefix and zero-padded counter that can run on across files',
                'The PDF viewer’s page box shows the same numbers as the print, including roman numerals',
                'Optionally leave blank pages unnumbered',
                'Numbers land in the visible corner of rotated and cropped pages',
                'Several PDFs at once, downloaded as one ZIP',
                'Runs in your browser, files are never uploaded',
            ]}
            tool={<PageNumbersTool />}
        >
            <ToolGuide
                title="How do I add page numbers to a PDF?"
                summary="Add your PDFs, pick where the numbers go and how they look, and check the preview of the first numbered page. The numbers are real text in the PDF, so they stay sharp when printed and can be searched. Everything runs on your device."
                questions={[
                    {
                        question: 'How do I skip the cover page?',
                        answer: 'Type 2- in Pages to number. The first chosen page gets the start number, so the page after the cover is numbered 1. Set Start at to 2 if you want it to read 2 instead.',
                    },
                    {
                        question: 'What does “Page 1 of N” count?',
                        answer: 'N is the number shown on the last numbered page. With every page numbered from 1 that is the page count; when you skip pages or start at another number it follows your choice.',
                    },
                    {
                        question: 'What is Bates numbering?',
                        answer: 'A label such as ACME000001 on every page, used to reference pages in legal and audit files. Set the prefix, how many digits and the first number. With several PDFs the count runs on from one file to the next, or you can start each file again.',
                    },
                    {
                        question: 'Why does the page box in my viewer matter?',
                        answer: 'Many viewers number pages from 1 even when the printed page says iv. With Match the viewer’s page numbers on, the PDF stores the printed numbers as page labels, so jumping to page 5 lands on the page that says 5. Pages that are not numbered keep the labels the file already had.',
                    },
                    {
                        question: 'Can I use other alphabets?',
                        answer: 'Not yet. The numbers use the standard PDF fonts, which cover Latin letters with accents and common symbols. The tool tells you which characters to remove.',
                    },
                    {
                        question: 'Why does my PDF show an error?',
                        answer: 'A password-protected PDF cannot be changed. Remove the password with Protect / Unlock PDF first, then add the unlocked copy.',
                    },
                ]}
            />
        </ToolPage>
    );
}
