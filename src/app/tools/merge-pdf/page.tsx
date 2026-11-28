

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { MergePdfClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'merge-pdf';

export const metadata: Metadata = {
  title: 'Merge PDF Online Free',
  description: 'Combine multiple PDF files into one document. Drag to reorder, rotate each file, and keep or standardize page sizes. Free and runs in your browser.',
  keywords: ['merge pdf', 'combine pdf', 'pdf merger', 'join pdf', 'merge pdf online', 'pdf combiner', 'free pdf merger'],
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
    <>
      <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <MergePdfClient />
      </div>
      <ToolGuide
          title={'What does the Merge PDF tool do?'}
          summary={'Merge PDF joins two or more PDF files into one in the order you arrange, with per-file rotation and optional A4, Letter or Legal page size, in your browser.'}
          questions={[
              {
                  question: 'Can I merge a password-protected PDF?',
                  answer: 'No. Encrypted files, including ones that only restrict editing or printing, are rejected. Remove restrictions first, for example with Protect & Unlock PDF if you know the password.',
              },
              {
                  question: 'Are bookmarks and form fields preserved?',
                  answer: 'Bookmarks are not carried over. Links to other pages of the same file are re-pointed. Form fields keep values but may no longer be editable.',
              },
          ]}
      />
    </>
  );
}
