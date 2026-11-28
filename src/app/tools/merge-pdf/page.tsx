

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
          summary={'Merge PDF takes two or more PDF files and joins their pages into a single PDF, in the order you arrange the file cards. You can rotate each file, keep original page sizes or fit every page onto A4, Letter or Legal. Merging happens in your browser.'}
          steps={[
              'Click Select PDF files or drop your documents onto the page.',
              'Drag the cards into order, and use the rotate button on any file that is sideways.',
              'Set the Output filename and choose Keep original or Standardize under Page size.',
              'Press Merge PDF to download the combined file.',
          ]}
          questions={[
              {
                  question: 'Can I merge a password-protected PDF?',
                  answer: 'No. Files that are encrypted, including ones that only restrict editing or printing, are rejected when you add them. Remove the password or restrictions first, for example with the Protect & Unlock PDF tool if you know the password, then add the unlocked copy.',
              },
              {
                  question: 'What does the Standardize page size option change?',
                  answer: 'Standardize scales each visible page to fit a portrait sheet and centres it. The choices are A4 at 210 × 297 mm, Letter at 8.5 × 11 inches and Legal at 8.5 × 14 inches. Keep original leaves every page at its current dimensions.',
              },
              {
                  question: 'Are bookmarks and form fields preserved?',
                  answer: 'Pages are copied into a new document, so the bookmark outline of the source files is not carried over. Links that point to another page of the same file are re-pointed to the copied page. Form fields keep their values but may no longer be editable.',
              },
          ]}
      />
    </>
  );
}
