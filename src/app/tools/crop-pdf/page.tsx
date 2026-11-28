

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
          summary="Crop PDF opens one PDF, lets you drag a crop box over each page or one box for all pages, and downloads a new file with those page boundaries. Presets cover A3 to A6, B5, US Letter, US Legal and four aspect ratios. The file is processed in your browser."
          steps={[
              'Press Select PDF file or drop a document on the page.',
              'Pick All pages or Per page, then choose a Crop format if you need one.',
              'Drag or resize the crop box, or move it with the arrow keys.',
              'Press Download cropped PDF.',
          ]}
          questions={[
              {
                  question: 'Does cropping delete the hidden content?',
                  answer: 'No. Cropping changes the visible page boundaries, and everything outside the box stays inside the file where other software can recover it. Do not use cropping to remove passwords, account numbers or other sensitive text.',
              },
              {
                  question: 'Which pages get trimmed?',
                  answer: 'Only the pages you crop. Each page starts with the box covering the whole page, and the download button stays disabled until a crop exists. In Per page mode, pages you leave alone keep their original boundaries.',
              },
              {
                  question: 'Can I crop a password protected PDF?',
                  answer: 'Not directly. The tool rejects encrypted files and asks you to unlock them first. Once the password protection is removed, load the unlocked copy here and crop it as usual.',
              },
          ]}
      />
    </>
  );
}
