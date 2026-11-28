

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
          summary={'PDF to Word takes one PDF and produces an editable DOCX file, carrying over text, bold, italic, font names and sizes, tables, page size and most images. Optional OCR reads scanned pages. Conversion runs in your browser, and the file is not uploaded.'}
          steps={[
              'Click Choose PDF file or drop a document onto the page.',
              'Wait for the converter to finish loading until Ready to convert appears.',
              'For scans, tick Use OCR for scanned pages and pick the Document language.',
              'Press Convert to Word, then Download Word file.',
          ]}
          questions={[
              {
                  question: 'Which layout features are lost in the Word file?',
                  answer: 'Text colours, heading styles, multi-column layouts and vector graphics are not recreated. Each line of text becomes its own paragraph, and images may move from their original position. Expect to tidy up complex designs after converting.',
              },
              {
                  question: 'Which OCR languages are available?',
                  answer: 'You can choose Indonesian with English, English, Spanish, French, German, Russian, Arabic, Hindi, Simplified Chinese, Japanese or Korean. OCR only runs on pages that have no selectable text, so pages that already contain text are not read twice.',
              },
              {
                  question: 'Why does the converter need a download first?',
                  answer: 'The conversion engine is a Python runtime with PDF and Word libraries that runs inside the browser. Opening the page fetches it from public servers, and OCR fetches language data when used. These downloads bring code to you; your PDF stays on the device.',
              },
          ]}
      />
    </>
  );
}
