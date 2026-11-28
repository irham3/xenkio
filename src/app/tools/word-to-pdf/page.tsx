
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ToolGuide } from '@/components/tools/tool-guide';
import { WordToPdfClient } from './client';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
    title: 'Word to PDF Converter',
    description: 'Convert Word documents (DOCX) to PDF in your browser. Keeps formatting, tables and images. Your file is never uploaded.',
    keywords: ['word to pdf', 'docx to pdf', 'convert word to pdf', 'word converter', 'free pdf converter', 'online word to pdf'],
};

export default function WordToPdfPage() {
    const tool = TOOLS.find(t => t.id === '4'); // ID 4 is Word to PDF in tools.ts

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Word to PDF",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Convert DOCX to PDF",
            "Preserve layout",
            "Secure processing"
        ]
    };

  return (
      <>
          <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <WordToPdfClient />
          </div>
          <ToolGuide
              title="How does Word to PDF conversion work here?"
              summary="Word to PDF takes a .docx document and produces a PDF in your browser without uploading the file. Convert to PDF downloads pages rendered as images, while Print or save as PDF opens the print dialog, where the saved file keeps selectable text. Page size follows the document."
              steps={[
                  "Drop a .docx file or press Select Word file.",
                  "Press Convert to PDF, or Print or save as PDF for selectable text.",
                  "Download the PDF, or choose Save as PDF in the print dialog.",
              ]}
              questions={[
                  {
                      question: "Why can I not select text in the downloaded PDF?",
                      answer: "The Convert to PDF button captures each rendered page as an image. If you need searchable or copyable text, use Print or save as PDF instead and pick Save as PDF as the printer in your browser's dialog.",
                  },
                  {
                      question: "Will the PDF look exactly like it does in Word?",
                      answer: "Not always. The document is laid out by a browser renderer, and fonts missing from your device are substituted, which can move line and page breaks. Review the output before sending it, especially for complex layouts.",
                  },
                  {
                      question: "Can I convert .doc or password protected files?",
                      answer: "No. Only unprotected .docx files are supported. Old binary .doc files and encrypted documents are rejected, so open them in a word processor and save an unprotected .docx copy first.",
                  },
              ]}
          />
      </>
  );
}
