
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { WordToPdfClient } from './client';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
    title: 'Word to PDF Converter - Convert DOCX to PDF Online Free | Xenkio',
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
        <div className="container mx-auto px-4 py-12 max-w-6xl">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            {/* Tool Header */}
            <div className="text-center mb-12">
                <h1 className="text-4xl font-extrabold text-gray-900 mb-4">{tool.title}</h1>
                <p className="text-xl text-gray-600 max-w-2xl mx-auto">{tool.description}</p>
            </div>

            {/* Feature UI (Client Component) */}
            <WordToPdfClient />
        </div>
    );
}
