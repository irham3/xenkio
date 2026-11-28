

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
              summary="Split PDF saves pages from one PDF as new documents, chosen by thumbnails, ranges such as 1-5, 8, 11-, or a size limit. Several results download as a ZIP."
              questions={[
                  {
                      question: "Can I stay under an upload limit?",
                      answer: "Yes. Split by file size in KB, MB or GB. A single page larger than the limit still gets its own file, with a warning.",
                  },
                  {
                      question: "Can it open a password protected PDF?",
                      answer: "No. Encrypted or restricted files are rejected, so remove the restrictions first. Files that open are processed in your browser, not uploaded.",
                  },
              ]}
          />
      </>
  );
}
