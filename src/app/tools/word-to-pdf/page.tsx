import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { WordToPdfClient } from './client';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Word to PDF Converter',
    description:
        'Convert Word documents (DOCX) to PDF in your browser. Keeps formatting, tables and images. Your file is never uploaded.',
    keywords: [
        'word to pdf',
        'docx to pdf',
        'convert word to pdf',
        'word converter',
        'free pdf converter',
        'online word to pdf',
    ],
};

export default function WordToPdfPage() {
    return (
        <ToolPage
            slug="word-to-pdf"
            name="Word to PDF"
            category="UtilitiesApplication"
            features={['Convert DOCX to PDF', 'Preserve layout', 'Secure processing']}
            tool={<WordToPdfClient />}
        >
            <ToolGuide
                title="How does Word to PDF conversion work here?"
                summary="Word to PDF turns a .docx file into a PDF in your browser without uploading it. Convert to PDF keeps the page layout, repeats headers and footers and leaves the text selectable."
                questions={[
                    {
                        question: 'Will the PDF look exactly like Word?',
                        answer: 'Not always. A browser renderer lays out the document and substitutes missing fonts, which can move line and page breaks. Review the output before sending.',
                    },
                    {
                        question: 'Can I convert .doc or protected files?',
                        answer: 'No. Only unprotected .docx files are supported. Open old .doc or encrypted documents in a word processor and save an unprotected .docx first.',
                    },
                ]}
            />
        </ToolPage>
    );
}
