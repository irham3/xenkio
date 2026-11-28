import { ExifViewerClient } from "./client"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "EXIF Viewer",
  description: "View EXIF metadata from photos: camera model, settings, GPS location, date and more. Photos are read in your browser and never uploaded.",

  openGraph: {
    title: "EXIF Viewer",
    description: "View EXIF metadata from photos: camera model, settings, GPS location, date and more. Photos are read in your browser and never uploaded.",
    type: "website",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "EXIF Viewer",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EXIF Viewer",
    description: "View EXIF metadata from photos: camera model, settings, GPS location, date and more. Photos are read in your browser and never uploaded.",
    images: ["/og-image.jpg"],
  },
}

export default function ExifViewerPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "EXIF Viewer",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description:
      "View EXIF metadata from photos: camera model, settings, GPS location, date and more. Photos are read in your browser and never uploaded.",
    featureList: [
      "View EXIF metadata",
      "Camera & lens info",
      "GPS location",
      "Capture settings (ISO, aperture, shutter speed)",
      "Export as JSON",
      "Client-side only",
    ],
  }

  return (
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ExifViewerClient />
    </div>
  )
}
