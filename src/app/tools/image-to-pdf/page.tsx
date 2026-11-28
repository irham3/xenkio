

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
            summary="Image to PDF places each JPG, PNG, WebP, GIF or BMP picture on its own page, as one PDF or a ZIP of PDFs, in your browser."
            questions={[
                {
                    question: 'Which page sizes and margins can I choose?',
                    answer: 'Standard paper size offers A4, Letter and Legal with margins of none, 20 or 48 points. Match image size sets one point per pixel, no margin, capped at 14,400 points on the longest side.',
                },
                {
                    question: 'Are photos recompressed?',
                    answer: 'JPG and PNG are normally embedded as they are. GIF, BMP and WebP are redrawn, opaque WebP as 92 percent JPEG, others as PNG. Only the first animation frame appears.',
                },
            ]}
        />
    </>
  );
}
