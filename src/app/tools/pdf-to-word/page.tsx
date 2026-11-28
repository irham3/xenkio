

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { PdfToWordClient } from './client';

const slug = 'pdf-to-word';

export const metadata: Metadata = {
    title: 'PDF to Word Converter Online Free',
    description: 'Convert PDF to Word documents online for free. Keeps bold, italic, font sizes and tables, with OCR for scanned pages. Your file stays on your device.',
    keywords: ['pdf to word', 'convert pdf to docx', 'pdf converter', 'pdf to word online', 'free pdf converter', 'pdf to editable word'],
    openGraph: {
        title: 'PDF to Word Converter | Xenkio',
        description: 'Convert PDF documents to editable Microsoft Word files. Free, with conversion done on your device.',
        type: 'website',
      images: [
        {
          url: '/og-image.jpg',
          width: 1200,
          height: 630,
          alt: 'Xenkio | Free Browser-Based Tools',
          type: 'image/jpeg',
        },
      ],

    }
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
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PdfToWordClient />
    </div>
  );
}
