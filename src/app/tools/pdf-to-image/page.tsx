import { Metadata } from 'next';
import PdfToImageClient from './client';

export const metadata: Metadata = {
    title: 'PDF to Image Converter',
    description: 'Convert PDF pages to high-quality images (JPG or PNG) instantly. Secure, client-side conversion requiring no uploads. Free and fast.',
    keywords: ['pdf to image', 'pdf to jpg', 'pdf to png', 'convert pdf', 'online pdf tool', 'pdf converter'],
    openGraph: {
        title: 'PDF to Image Converter | Free Online Tool',
        description: 'Convert PDF files to high-resolution images instantly in your browser.',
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

export default function PdfToImagePage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "PDF to Image",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Convert PDF pages to high-quality JPG or PNG images.",
        "featureList": [
            "Convert PDF to JPG/PNG",
            "High resolution output",
            "Batch extraction",
            "Privacy focused"
        ]
    };

  return (
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PdfToImageClient />

      <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Why use our PDF to Image tool?</h2>
          <ul className="space-y-3">
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
              <span><strong className="font-semibold text-ink">High resolution:</strong> Choose up to 300 DPI for print-quality exports.</span>
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
              <span><strong className="font-semibold text-ink">Privacy first:</strong> Your files never leave your device. Processing happens locally.</span>
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
              <span><strong className="font-semibold text-ink">Bulk export:</strong> Download all pages, or a selection, as a ZIP archive.</span>
            </li>
          </ul>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">How to convert</h2>
          <p className="leading-relaxed">
            Your document is never uploaded. Each page is rendered by Mozilla&apos;s PDF.js engine
            inside your browser.
          </p>
          <p className="leading-relaxed">
            Simply drop your PDF, select your preferred format (JPG for smaller size, PNG for best quality),
            adjust the resolution, choose all pages or a selection, and convert.
          </p>
        </section>
      </div>
    </div>
  );
}
