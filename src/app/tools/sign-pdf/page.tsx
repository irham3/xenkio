
import { Metadata } from 'next';
import SignPdfClient from './client';

export const metadata: Metadata = {
    title: 'Sign PDF | Free Online PDF Signature Tool',
    description: 'Sign PDF documents online for free. Draw, type or upload your signature and place it anywhere on your PDF. No registration required.',
    keywords: ['sign pdf', 'virtual signature', 'pdf signature', 'draw signature', 'free online pdf signer'],
    openGraph: {
        title: 'Sign PDF | Add Signature to PDF Online',
        description: 'Add your signature to PDF documents in your browser, without installing software.',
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

export default function SignPdfPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Sign PDF",
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Sign PDF documents directly in your browser. Secure, fast, and free.",
        "featureList": [
            "Draw signature",
            "Type signature",
            "Upload signature image",
            "Place signature anywhere",
            "Multi-page support",
            "Download signed PDF"
        ]
    };

  return (
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SignPdfClient />

      <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Easy PDF signing</h2>
          <p className="leading-relaxed">
            Our PDF signing tool allows you to create a signature by drawing with your mouse or finger, typing your name, or uploading an image. Open your PDF, create your signature, and drag it into position. It is a visual signature, not a certificate-based digital signature.
          </p>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Secure and private</h2>
          <p className="leading-relaxed">
            All processing happens in your browser. Your files are never uploaded to our servers, ensuring complete privacy and security for your sensitive documents.
          </p>
        </section>
      </div>
    </div>
  );
}
