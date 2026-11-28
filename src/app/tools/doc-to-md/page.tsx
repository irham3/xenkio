import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { DocToMdClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'doc-to-md';

export const metadata: Metadata = {
    title: 'Document to Markdown Converter Online',
    description: 'Convert PDF, Microsoft Word (DOCX), Excel (XLSX), PPTX and more to Markdown (MD) online. Free browser-based conversion without uploading files.',
    keywords: ['document to markdown', 'pdf to md', 'word to md', 'docx to markdown', 'excel to markdown', 'markdown converter'],
};

export default function DocToMdPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Document to Markdown",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Convert PDF to Markdown",
            "Convert Word to Markdown",
            "Convert Excel to Markdown",
            "Convert PPTX to Markdown",
            "100% Client-side conversion"
        ]
    };

  return (
    <>
      <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <DocToMdClient />
      </div>
      <ToolGuide
          title="Which files does Document to Markdown convert?"
          summary="Document to Markdown converts PDF, DOCX, XLSX, PPTX, HTML, CSV, JSON, RTF and plain text into Markdown in your browser, up to 50 files of 50 MB each."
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
    </>
  );
}
