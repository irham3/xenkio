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
          summary="EXIF Viewer reads the metadata stored inside a JPEG, TIFF, HEIC, AVIF or PNG photo and groups it into camera, capture settings, date and time, GPS location and other tags. You can copy the data or export it as a JSON file. The photo is read in your browser."
          steps={[
              'Click the drop area or drag a photo onto it.',
              'Open each section to read its tags.',
              'Press Copy JSON or Export to keep the metadata.',
              'Press Clear to load another photo.',
          ]}
          questions={[
              {
                  question: 'Why does my photo show no GPS location?',
                  answer: 'The file may never have had it. Location tagging can be switched off in the camera, and many apps and websites strip metadata when a picture is shared or edited. Check the original file straight from the device if you can.',
              },
              {
                  question: 'Does viewing the location share it?',
                  answer: 'Reading the photo happens on your device. When coordinates exist, a View on OpenStreetMap link appears. Opening that link sends the latitude and longitude to openstreetmap.org, so leave it unclicked if the location is private.',
              },
              {
                  question: 'Can this tool remove EXIF data?',
                  answer: 'No. It displays and exports metadata but does not modify the photo or save a cleaned copy. The capture time is shown as the camera recorded it, without converting it to your time zone.',
              },
          ]}
      />
    </>
  )
}
