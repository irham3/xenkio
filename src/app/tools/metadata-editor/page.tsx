import { Metadata } from "next"
import { ToolGuide } from "@/components/tools/tool-guide"
import { MetadataEditorClient } from "./client"

const description =
    "Edit or remove PDF and Office metadata, strip EXIF from JPEG, and get commands for file dates and Where from. Files stay on your device."

export const metadata: Metadata = {
    title: "File Metadata Editor",
    description,
}

export default function MetadataEditorPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "Metadata Editor",
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        description,
        featureList: [
            "Edit PDF, DOCX, XLSX and PPTX properties",
            "Remove document metadata",
            "Remove EXIF, XMP and IPTC from JPEG",
            "macOS and Windows commands for file dates and download origin",
        ],
    }

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
                <MetadataEditorClient />
            </div>
            <ToolGuide
                title="What can the Metadata Editor change?"
                summary="Metadata Editor changes the author, title, dates and other properties stored inside PDF and Office files, and removes EXIF, XMP and IPTC data from JPEG photos. It runs in your browser and saves a new copy."
                questions={[
                    {
                        question: "Can it change Where from on a Mac?",
                        answer: "Not directly. macOS keeps Where from outside the file, where websites have no access. The tool writes a Terminal command that removes or replaces it, and you run that command yourself.",
                    },
                    {
                        question: "Why does the downloaded copy show this site as its source?",
                        answer: "Your browser records where each download came from. Use the Remove option in the file dates panel to clear it from the downloaded copy.",
                    },
                    {
                        question: "Does removing metadata make a file anonymous?",
                        answer: "Not always. Text, comments, tracked changes and data inside embedded images can still identify a person. Check the content before sharing a file.",
                    },
                ]}
            />
        </>
    )
}
