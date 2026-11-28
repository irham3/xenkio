

import { ImageCompressorClient } from "./client"
import { Metadata } from "next"
import { ToolGuide } from "@/components/tools/tool-guide"

export const metadata: Metadata = {
  title: "Image Compressor",
  description: "Compress JPG, PNG and WebP images in your browser with quality and size controls, then download them individually or as a ZIP.",
}

export default function ImageCompressorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Image Compressor",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Compress JPG, PNG and WebP images in your browser with quality and size controls, then download them individually or as a ZIP.",
    "featureList": [
      "Compress JPG/PNG/WebP",
      "Adjustable quality and maximum side length",
      "Batch processing",
      "Images processed in the browser"
    ]
  };

  return (
    <>
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
          <ImageCompressorClient />
        </div>
        <ToolGuide
            title="How does the Image Compressor shrink files?"
            summary="Image Compressor takes one or many JPG, PNG or WebP images, re-encodes them in your browser at the quality and maximum side length you choose, and returns smaller files in the same format. Each result shows the old size, new size and percentage saved, with single or ZIP downloads."
            steps={[
                'Drop your images or click the upload area.',
                'Set the Quality slider and the Max Width / Height slider.',
                'Press Compress All Images, or Compress next to a single file.',
                'Download files one at a time or press Download All (ZIP).',
            ]}
            questions={[
                {
                    question: 'Are my images uploaded to a server?',
                    answer: 'No, compression runs on your device. The compression library may fetch its background worker script from the cdn.jsdelivr.net network, which is a code download only. Your image data stays in the browser tab.',
                },
                {
                    question: 'Will compression lower the image quality?',
                    answer: 'It can. Quality runs from 10 to 100 percent and starts at 80 percent. JPG and WebP are re-encoded with loss, PNG files may have their color count reduced, and anything with a longer side than the maximum (1920 px by default) is scaled down.',
                },
                {
                    question: 'Why does a file say Already optimal?',
                    answer: 'When the re-encoded version is not smaller than the file you added, the tool keeps your original and labels it Already optimal. That original is what you download, so its dimensions and quality are unchanged even if you set a smaller maximum size.',
                },
            ]}
        />
    </>
  )
}
