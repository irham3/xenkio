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
          summary="Document to Markdown converts PDF, DOCX, XLSX, PPTX, HTML, CSV, JSON, RTF and plain text files into Markdown, with EPUB and ZIP available in the Preload all mode. It runs Python converters inside your browser, shows editable output with a preview, and saves .md files individually or in a ZIP."
          steps={[
              'Choose Preload all or Lazy load as the loading strategy.',
              'Press Choose file or drop up to 50 files of 50 MB each.',
              'Convert the files and edit the Markdown if needed.',
              'Copy the text, download the .md file, or press Download ZIP.',
          ]}
          questions={[
              {
                  question: 'Are my documents uploaded to a server?',
                  answer: 'No. Conversion happens in your browser. The converter itself is downloaded when the page loads: the Pyodide Python runtime comes from the jsDelivr CDN, followed by the Python packages needed to read each format, so an internet connection is required.',
              },
              {
                  question: 'Can it read scanned PDFs?',
                  answer: 'No. The converter extracts existing text and has no OCR. A scanned PDF with only page images produces an error that points you to the PDF to Word tool with OCR instead.',
              },
              {
                  question: 'Does it open old .doc, .xls or .ppt files?',
                  answer: 'No. Save them as .docx, .xlsx or .pptx first. Outlook .msg files are not supported either. EPUB and ZIP files need the Preload all strategy, which relies on Microsoft MarkItDown.',
              },
          ]}
      />
    </>
  );
}
