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
    </div>
  );
}
