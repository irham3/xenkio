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

      <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">How PDF compression works</h2>
          <p className="leading-relaxed">
            The JPEG images inside your document are re-encoded at the quality and resolution of the level you
            pick, and the file structure is repacked. A result is offered only when it is smaller than the original.
          </p>
          <ul className="list-disc space-y-2 pl-5 marker:text-primary">
            <li>Text and vector graphics are left untouched unless you flatten pages</li>
            <li>All processing happens in your browser for privacy</li>
            <li>Three compression levels for different needs</li>
          </ul>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Compression levels</h2>
          <dl className="divide-y divide-gray-200 [&>div]:py-3">
            <div>
              <dt className="font-semibold text-ink">Low</dt>
              <dd>Minimal quality loss, best for documents with detailed images</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">Medium</dt>
              <dd>Balanced compression for email and web sharing</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">High</dt>
              <dd>Smallest files, with visibly softer images</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
