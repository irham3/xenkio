

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { CropPdfClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'Crop PDF Online Free - Trim PDF Pages',
    description: 'Crop PDF pages online for free. Visually trim margins, hide headers and footers, or resize page area. All pages or per-page cropping. No upload required.',
    keywords: ['crop pdf', 'trim pdf', 'pdf cropper', 'remove pdf margins', 'resize pdf pages', 'cut pdf margins', 'free pdf crop tool'],
};

export default function CropPdfPage() {
    const tool = TOOLS.find(t => t.href === '/tools/crop-pdf');

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Crop PDF",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Visual PDF crop editor",
            "Crop all pages or individually",
            "Hide margins and headers",
            "Instant download",
            "100% local processing"
        ]
    };

  return (
    <>
      <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <CropPdfClient />
      </div>
      <ToolGuide
          title="How does Crop PDF trim pages?"
          summary="Crop PDF opens one PDF, lets you drag a crop box per page or one for all pages, and downloads a new file with those page boundaries. It runs in your browser."
          questions={[
              {
                  question: 'Does cropping delete the hidden content?',
                  answer: 'No. Content outside the box stays in the file and can be recovered. Do not use cropping to remove passwords, account numbers or other sensitive text.',
              },
              {
                  question: 'Can I crop a password protected PDF?',
                  answer: 'Not directly. Encrypted files are rejected, so remove the password protection first and load the unlocked copy.',
              },
          ]}
      />
    </>
  );
}
