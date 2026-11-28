
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { WordToPdfClient } from './client';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
    title: 'Word to PDF Converter',
    description: 'Convert Word documents (DOCX) to PDF in your browser. Keeps formatting, tables and images. Your file is never uploaded.',
    keywords: ['word to pdf', 'docx to pdf', 'convert word to pdf', 'word converter', 'free pdf converter', 'online word to pdf'],
    openGraph: {
        title: 'Word to PDF Converter - Professional & Free | Xenkio',
        description: 'Convert Word files to PDF. No file upload required; processing happens on your device.',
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
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WordToPdfClient />
    </div>
  );
}
