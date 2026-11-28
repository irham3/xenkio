import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { PDFCompressorClient } from './client';

const slug = 'pdf-compressor';



export const metadata: Metadata = {
    title: 'PDF Compressor - Reduce File Size Online',
    description: 'Compress PDF files online for free. Reduce the size of your PDF documents while maintaining quality. Secure browser-based processing with instant download.',
    keywords: ['compress pdf', 'reduce pdf size', 'online pdf compressor', 'shrink pdf', 'pdf optimizer'],
    openGraph: {
        title: 'PDF Compressor - Reduce File Size Online',
        description: 'Compress PDF files online for free. Reduce file size while maintaining quality. Secure, fast, and easy to use.',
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

    },
};

export default function PDFCompressorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "PDF Compressor",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Three compression levels (Low, Medium, High)",
            "Text and vector graphics stay selectable",
            "Browser-based processing for privacy",
            "Metadata removal option",
            "Progress tracking",
            "Instant download"
        ]
    };

  return (
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PDFCompressorClient />

      <section className="mt-12 space-y-4 border-t border-gray-200 pt-12">
        <h2 className="text-xl font-semibold tracking-tight text-ink">How PDF compression works</h2>
        <ul className="max-w-2xl list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
          <li>JPEG images inside the document are re-encoded at the quality and resolution of the level you pick.</li>
          <li>Text and vector graphics are left untouched unless you flatten pages.</li>
          <li>A result is offered only when it is smaller than the original.</li>
          <li>Photo-heavy PDFs shrink the most, while text-only files are often already close to their smallest size.</li>
        </ul>
      </section>
    </div>
  );
}
