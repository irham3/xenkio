

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ToolGuide } from '@/components/tools/tool-guide';
import { SplitPdfClient } from './client';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
    title: 'Split PDF Online Free - Extract Pages from PDF',
    description: 'Split PDF files online for free. Extract specific pages or split PDF by ranges. Fast, secure, and easy to use PDF splitter tool.',
    keywords: ['split pdf', 'extract pdf pages', 'separate pdf', 'cut pdf', 'pdf splitter', 'free pdf splitter', 'online pdf tool'],
};

export default function SplitPdfPage() {
    const tool = TOOLS.find(t => t.href === '/tools/split-pdf');

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Split PDF",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Split PDF by page ranges",
            "Extract specific pages",
            "Instant download",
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
            <SplitPdfClient />
          </div>
          <ToolGuide
              title="What does the Split PDF tool do?"
              summary="Split PDF takes one PDF file and saves selected pages as new PDF documents. You can pick pages from thumbnails, type ranges such as 1-5, 8, 11-, or cap the size of each output file. A single result downloads as a PDF and several results download together in a ZIP archive."
              steps={[
                  "Drop a PDF onto the box or press Select PDF file.",
                  "Choose Custom ranges or Split by file size.",
                  "Click pages, type page ranges, or enter the maximum size per file.",
                  "Press Split PDF to download the result.",
              ]}
              questions={[
                  {
                      question: "How do I extract only some pages into one file?",
                      answer: "In Custom ranges, select the pages or type their numbers, then tick Merge all ranges into one PDF file. Without that box, each comma separated range becomes its own file. Each page into a separate PDF file does the opposite and writes one document per page.",
                  },
                  {
                      question: "Can I split a PDF to stay under an upload limit?",
                      answer: "Yes. Choose Split by file size and enter a limit in KB, MB or GB. Consecutive pages are packed into each part based on its saved size. A single page larger than the limit still gets its own file, and a warning tells you.",
                  },
                  {
                      question: "Can it open a password protected PDF?",
                      answer: "No. Encrypted or restricted files are rejected when loaded, so remove the password or restrictions first. Files that open are processed in your browser and are not uploaded to a server.",
                  },
              ]}
          />
      </>
  );
}
