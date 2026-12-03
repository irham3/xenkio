import { ExifViewerClient } from "./client"
import { Metadata } from "next"
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
  title: "EXIF Viewer",
  description: "View EXIF metadata from photos: camera model, settings, GPS location, date and more. Photos are read in your browser and never uploaded.",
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
    <>
      <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ExifViewerClient />
      </div>
      <ToolGuide
          title="What does the EXIF Viewer show?"
          summary="EXIF Viewer reads metadata from a JPEG, TIFF, HEIC, AVIF or PNG photo in your browser, groups camera, capture, date and GPS tags, and exports them as JSON."
          questions={[
              {
                  question: 'Does viewing the location share it?',
                  answer: 'Reading happens on your device. Opening the View on OpenStreetMap link sends latitude and longitude to openstreetmap.org, so skip it if the location is private.',
              },
              {
                  question: 'Can this tool remove EXIF data?',
                  answer: 'Not here. Use the Metadata Editor tool to save a copy of a JPEG without it. Capture time is shown as the camera recorded it, without time zone conversion.',
              },
          ]}
      />
    </>
  )
}
