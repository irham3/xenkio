import { Metadata } from 'next';
import { DocToMdClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Document to Markdown Converter Online',
    description:
        'Convert PDF, Microsoft Word (DOCX), Excel (XLSX), PPTX and more to Markdown (MD) online. Free browser-based conversion without uploading files.',
    keywords: [
        'document to markdown',
        'pdf to md',
        'word to md',
        'docx to markdown',
        'excel to markdown',
        'markdown converter',
    ],
};

export default function DocToMdPage() {
    return (
        <ToolPage
            slug="doc-to-md"
            name="Document to Markdown"
            category="UtilitiesApplication"
            features={[
                'Convert PDF to Markdown',
                'Convert Word to Markdown',
                'Convert Excel to Markdown',
                'Convert PPTX to Markdown',
                '100% Client-side conversion',
            ]}
            tool={<DocToMdClient />}
        >
            <ToolGuide
                title="Which files does Document to Markdown convert?"
                summary="Document to Markdown converts PDF, DOCX, XLSX, PPTX, HTML, CSV, JSON, RTF and plain text into Markdown in your browser, any number of files at a time."
                questions={[
                    {
                        question: 'Are my documents uploaded to a server?',
                        answer: 'No. It does need internet: the Pyodide Python runtime loads from the jsDelivr CDN, followed by the Python packages for each format.',
                    },
                    {
                        question: 'Which files will it not read?',
                        answer: 'Scanned PDFs, since there is no OCR, and old .doc, .xls, .ppt or Outlook .msg files. EPUB and ZIP need the Preload all mode.',
                    },
                ]}
            />
        </ToolPage>
    );
}
