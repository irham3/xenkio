import { Metadata } from 'next';
import { PdfToWordClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'PDF to Word Converter Online Free',
    description:
        'Convert PDF to Word documents online for free. Keeps bold, italic, font sizes and tables, with OCR for scanned pages. Your file stays on your device.',
    keywords: [
        'pdf to word',
        'convert pdf to docx',
        'pdf converter',
        'pdf to word online',
        'free pdf converter',
        'pdf to editable word',
    ],
};

export default function PdfToWordPage() {
    return (
        <ToolPage
            slug="pdf-to-word"
            name="PDF to Word"
            category="UtilitiesApplication"
            features={[
                'Convert PDF to DOCX',
                'Keep bold, italic, font sizes and tables',
                'OCR for scanned pages',
                'Client-side conversion',
            ]}
            tool={<PdfToWordClient />}
        >
            <ToolGuide
                title={'What does the PDF to Word converter keep?'}
                summary={
                    'PDF to Word turns one PDF into an editable DOCX, keeping text, bold, italic, fonts, tables, page size and most images. It runs in your browser without uploading the file.'
                }
                questions={[
                    {
                        question: 'Which layout features are lost?',
                        answer: 'Text colors, heading styles, multi-column layouts and vector graphics are not recreated. Each line becomes its own paragraph, and images may move.',
                    },
                    {
                        question: 'Why does the converter need a download?',
                        answer: 'Editable text flow runs on a Python engine, and OCR for pages without selectable text needs language data. Both come from public servers only when you press Download, and then work offline. Exact layout needs neither.',
                    },
                ]}
            />
        </ToolPage>
    );
}
