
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
              summary="Word to PDF turns a .docx file into a PDF in your browser without uploading it. Convert to PDF makes image pages; Print or save as PDF keeps selectable text."
              questions={[
                  {
                      question: "Will the PDF look exactly like Word?",
                      answer: "Not always. A browser renderer lays out the document and substitutes missing fonts, which can move line and page breaks. Review the output before sending.",
                  },
                  {
                      question: "Can I convert .doc or protected files?",
                      answer: "No. Only unprotected .docx files are supported. Open old .doc or encrypted documents in a word processor and save an unprotected .docx first.",
                  },
              ]}
          />
      </>
  );
}
