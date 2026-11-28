

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { PdfToWordClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'pdf-to-word';

export const metadata: Metadata = {
    title: 'PDF to Word Converter Online Free',
    description: 'Convert PDF to Word documents online for free. Keeps bold, italic, font sizes and tables, with OCR for scanned pages. Your file stays on your device.',
    keywords: ['pdf to word', 'convert pdf to docx', 'pdf converter', 'pdf to word online', 'free pdf converter', 'pdf to editable word'],
};

export default function PdfToWordPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "PDF to Word",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Convert PDF to DOCX",
            "Keep bold, italic, font sizes and tables",
            "OCR for scanned pages",
            "Client-side conversion"
        ]
    };

  return (
    <>
      <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <PdfToWordClient />
      </div>
      <ToolGuide
          title={'What does the PDF to Word converter keep?'}
          summary={'PDF to Word turns one PDF into an editable DOCX, keeping text, bold, italic, fonts, tables, page size and most images. It runs in your browser without uploading the file.'}
          questions={[
              {
                  question: 'Which layout features are lost?',
                  answer: 'Text colors, heading styles, multi-column layouts and vector graphics are not recreated. Each line becomes its own paragraph, and images may move.',
              },
              {
                  question: 'Why does the converter need a download?',
                  answer: 'Its in-browser Python engine is fetched from public servers when the page opens. Optional OCR, for pages without selectable text, fetches language data when used.',
              },
          ]}
      />
    </>
  );
}
