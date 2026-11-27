"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { useDropzone, FileRejection } from "react-dropzone"
import { toast } from "sonner"
import { Plus, Trash } from '@phosphor-icons/react/dist/ssr';
import JSZip from "jszip"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ConversionOptions, ImageFile } from "@/features/image-to-pdf/types"
import { ImageUploader } from "@/features/image-to-pdf/components/image-uploader"
import { ImageGrid } from "@/features/image-to-pdf/components/image-grid"
import { ImageSettings } from "@/features/image-to-pdf/components/image-settings"
import { createPdfFromImages } from "@/features/image-to-pdf/lib/convert"
import { downloadBlob, pdfBlob } from "@/features/merge-pdf/lib/pdf-utils"

const DEFAULT_OPTIONS: ConversionOptions = {
  pageMode: "original",
  standardSize: "A4",
  orientation: "auto",
  margin: "none",
  outputMode: "single",
}

/** Creates a preview entry, rejecting files the browser cannot decode. */
async function loadImage(file: File): Promise<ImageFile> {
  const preview = URL.createObjectURL(file)
  const probe = new window.Image()
  probe.src = preview
  try {
    await probe.decode()
  } catch (error) {
    URL.revokeObjectURL(preview)
    throw error
  }
  return { id: crypto.randomUUID(), file, name: file.name, size: file.size, preview }
}

const revokePreviews = (images: ImageFile[]) => images.forEach((image) => URL.revokeObjectURL(image.preview))

async function convertAndDownload(images: ImageFile[], options: ConversionOptions): Promise<void> {
  const pdfName = (image: ImageFile) => image.name.replace(/\.[^/.]+$/, "")

  if (options.outputMode === "single" || images.length === 1) {
    const filename = options.outputMode === "single" ? "images" : pdfName(images[0])
    downloadBlob(pdfBlob(await createPdfFromImages(images, options)), `${filename}.pdf`)
    return
  }

  const zip = new JSZip()
  const used = new Set<string>()
  for (const image of images) {
    // photo.jpg and photo.png must not overwrite each other in the archive.
    let name = pdfName(image)
    for (let copy = 2; used.has(name.toLowerCase()); copy++) name = `${pdfName(image)}-${copy}`
    used.add(name.toLowerCase())
    zip.file(`${name}.pdf`, await createPdfFromImages([image], options))
  }
  downloadBlob(await zip.generateAsync({ type: "blob" }), "converted_images.zip")
}

export function ImageToPdfClient() {
  const [images, setImages] = useState<ImageFile[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [pendingLoads, setPendingLoads] = useState(0)
  const [options, setOptions] = useState<ConversionOptions>(DEFAULT_OPTIONS)
  // Bumped on reset and unmount so images still decoding are discarded.
  const listVersion = useRef(0)
  const imagesRef = useRef(images)

  useEffect(() => {
    imagesRef.current = images
  }, [images])

  // Previews are only released on removal or when leaving the page.
  useEffect(() => () => {
    listVersion.current += 1
    revokePreviews(imagesRef.current)
  }, [])

  const onDrop = useCallback(async (acceptedFiles: File[], rejections: FileRejection[]) => {
    const failures = rejections.map(({ file }) => file.name)
    const version = listVersion.current
    setPendingLoads((count) => count + 1)

    const loaded: ImageFile[] = []
    for (const file of acceptedFiles) {
      try {
        loaded.push(await loadImage(file))
      } catch (error) {
        console.warn(`Failed to load image: ${file.name}`, error)
        failures.push(file.name)
      }
    }

    setPendingLoads((count) => count - 1)
    if (version !== listVersion.current) {
      revokePreviews(loaded)
      return
    }
    if (failures.length > 0) toast.error(`Not a supported image: ${failures.join(", ")}`)
    if (loaded.length > 0) setImages((prev) => [...prev, ...loaded])
  }, [])

  const { getRootProps, getInputProps, isDragActive, open: openFileDialog } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
      "image/gif": [".gif"],
      "image/bmp": [".bmp"],
    },
    noClick: images.length > 0, // Disable click on container when images exist (to allow button click)
    noKeyboard: true
  })

  const removeImage = (id: string) => {
    revokePreviews(images.filter((image) => image.id === id))
    setImages((prev) => prev.filter((image) => image.id !== id))
  }

  const handleReset = () => {
    listVersion.current += 1
    revokePreviews(images)
    setImages([])
    setOptions(DEFAULT_OPTIONS)
  }

  const convertToPdf = async () => {
    if (images.length === 0) return
    setIsProcessing(true)

    try {
      await convertAndDownload(images, options)
    } catch (error) {
      console.error("Conversion failed:", error)
      toast.error(error instanceof Error ? error.message : "Failed to convert images to PDF.")
    } finally {
      setIsProcessing(false)
    }
  }

  if (images.length === 0) {
    return (

      <div className="py-12">
        <ImageUploader
          isDragActive={isDragActive}
          getRootProps={getRootProps}
          getInputProps={getInputProps}
        />

        {/* Features Section */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto px-4 text-center">
          <div className="space-y-3 p-6 bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mx-auto text-primary-600 mb-4">
              <Plus className="w-6 h-6"  weight="duotone"/>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Easy to Use</h3>
            <p className="text-gray-600 text-sm leading-relaxed">
              Drag & drop your images, reorder them as needed, and convert them to PDF in seconds.
            </p>
          </div>
          <div className="space-y-3 p-6 bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mx-auto text-primary-600 mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="8" height="18" x="3" y="3" rx="1" /><path d="M7 3v18" /><rect width="8" height="18" x="13" y="3" rx="1" /></svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Custom Formatting</h3>
            <p className="text-gray-600 text-sm leading-relaxed">
              Choose between standard page sizes (A4, Letter) or keep original image dimensions.
            </p>
          </div>
          <div className="space-y-3 p-6 bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mx-auto text-primary-600 mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22h6a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v10" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M10.4 12.6a2 2 0 1 1 3 3L8 21l-4 1 1-4Z" /></svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Secure & Private</h3>
            <p className="text-gray-600 text-sm leading-relaxed">
              File processing happens entirely in your browser. No files are uploaded to any server.
            </p>
          </div>
        </div>
      </div>
    )
  }


  // Active Workspace View
  return (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Left: Preview Grid, also the drop target for more images */}
      <div
        {...getRootProps({ className: cn("space-y-4 lg:col-span-3 rounded-2xl", isDragActive && "ring-2 ring-primary-500 ring-offset-4") })}
      >
        <input {...getInputProps()} />
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            Preview & Reorder
          </h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={openFileDialog} className="cursor-pointer">
              <Plus className="w-4 h-4 mr-2"  weight="duotone"/>
              Add Images
            </Button>
            <Button variant="ghost" size="sm" onClick={handleReset} disabled={isProcessing} className="text-red-600 hover:text-red-700 hover:bg-red-50 cursor-pointer">
              <Trash className="w-4 h-4 mr-2"  weight="duotone"/>
              Clear All
            </Button>
          </div>
        </div>

        <ImageGrid
          images={images}
          onReorder={setImages}
          onRemove={removeImage}
        />

        {/* Helper text */}
        <p role="status" className="text-sm text-center text-gray-400 mt-2">
          {pendingLoads > 0 ? "Reading images..." : "Drag to reorder. Drop more images here to add them."}
        </p>
      </div>

      {/* Right: Gear Panel */}
      <ImageSettings
        images={images}
        options={options}
        onOptionsChange={setOptions}
        onReset={handleReset}
        onConvert={convertToPdf}
        isProcessing={isProcessing}
        isLoading={pendingLoads > 0}
      />
    </div>
  )
}
