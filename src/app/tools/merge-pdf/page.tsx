

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { MergePdfClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'merge-pdf';

export const metadata: Metadata = {
  title: 'Merge PDF Online Free',
  description: 'Combine multiple PDF files into one document. Drag to reorder, rotate pages, customize output. Fast, free, and secure PDF merger tool.',
  keywords: ['merge pdf', 'combine pdf', 'pdf merger', 'join pdf', 'merge pdf online', 'pdf combiner', 'free pdf merger'],
  openGraph: {
    title: 'Merge PDF Online Free | Xenkio',
    description: 'Combine multiple PDF files into one document instantly with our free PDF merger tool.',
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

export default function MergePdfPage() {
  const tool = TOOLS.find(t => t.slug === slug);

  if (!tool) {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Merge PDF",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": tool.description,
    "featureList": [
      "Combine multiple PDFs",
      "Drag and drop reordering",
      "Secure client-side processing",
      "Fast and free"
    ]
  };

  return (
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <MergePdfClient />
    </div>
  );
}
