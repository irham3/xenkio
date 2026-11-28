

import { ImageToPdfClient } from "./client"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Image to PDF Converter",
  description: "Convert images to PDF documents. Choose page size options, combine multiple images into one PDF or create separate files for each image.",
  openGraph: {
    title: "Image to PDF Converter | Xenkio Tools",
    description: "Convert images to PDF documents. Choose page size options, combine multiple images into one PDF or create separate files.",
    type: "website",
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
  twitter: {
    card: "summary_large_image",
    title: "Image to PDF Converter | Xenkio Tools",
    description: "Convert images to PDF documents. Choose page size options, combine multiple images into one PDF or create separate files.",
    images: ['/og-image.jpg'],

  },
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
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ImageToPdfClient />
    </div>
  );
}
