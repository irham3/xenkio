

import { ImageToPdfClient } from "./client"
import { Metadata } from "next"
import { ToolGuide } from "@/components/tools/tool-guide"

export const metadata: Metadata = {
  title: "Image to PDF Converter",
  description: "Convert images to PDF documents. Choose page size options, combine multiple images into one PDF or create separate files for each image.",
}

export default function ImageToPdfPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Image to PDF Converter",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Convert images to PDF documents. Choose page size options, combine multiple images into one PDF or create separate files for each image.",
    "featureList": [
      "Multiple image format support (JPG, PNG, WebP)",
      "Drag and drop reordering",
      "Page size customization",
      "Single or batch PDF generation",
      "Client-side processing"
    ]
  }

  return (
    <>
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
          <ImageToPdfClient />
        </div>
        <ToolGuide
            title="What does the Image to PDF converter produce?"
            summary="Image to PDF takes JPG, PNG, WebP, GIF or BMP pictures and places each one on its own PDF page, either combined into a single document or saved as separate PDFs in a ZIP file. Page size, orientation and margins are adjustable, and your files are processed in the browser."
            steps={[
                'Select images or drag them into the page.',
                'Drag the thumbnails into the order you want.',
                'Pick Match image size or Standard paper size, then the Output option.',
                'Press Convert and download.',
            ]}
            questions={[
                {
                    question: 'Which page sizes and margins can I choose?',
                    answer: 'Standard paper size offers A4, Letter and Legal with Auto, Portrait or Landscape orientation. Margins are None, Small (20 points) or Large (48 points). Match image size sets one point per pixel with no margin, capped at 14,400 points on the longest side.',
                },
                {
                    question: 'Are photos recompressed inside the PDF?',
                    answer: 'JPG and PNG files are normally embedded as they are, and JPG camera orientation is respected. GIF, BMP and WebP are redrawn first: opaque WebP is stored as JPEG at 92 percent quality, others as PNG. Only the first frame of an animation appears.',
                },
            ]}
        />
    </>
  );
}
