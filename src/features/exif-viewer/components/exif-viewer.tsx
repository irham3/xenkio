"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import exifr from "exifr"
import Image from "next/image"
import {
  UploadSimple,
  X,
  Camera,
  MapPin,
  CalendarBlank,
  SlidersHorizontal,
  Info,
  Tag,
  Copy,
  Check,
  DownloadSimple,
  CaretDown,
  CaretUp,
} from "@phosphor-icons/react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  buildSections,
  formatFileSize,
  getCoordinates,
  toJson,
  type ExifData,
  type ExifSection,
} from "../lib/exif-format"

interface Photo {
  file: File
  url: string
  /** null while the file is being read. */
  exif: ExifData | null
}

const SECTION_ICONS = {
  camera: Camera,
  settings: SlidersHorizontal,
  datetime: CalendarBlank,
  gps: MapPin,
  other: Tag,
} satisfies Record<ExifSection["id"], typeof Camera>

// HEIC files often arrive with an empty MIME type.
const IMAGE_EXTENSION = /\.(jpe?g|tiff?|png|heic|heif|avif)$/i

const isExifData = (value: unknown): value is ExifData => typeof value === "object" && value !== null

async function readExif(file: File): Promise<ExifData> {
  const data: unknown = await exifr.parse(file, {
    tiff: true,
    exif: true,
    gps: true,
    xmp: true,
    iptc: true,
    ihdr: true,
    mergeOutput: true,
  })
  return isExifData(data) ? data : {}
}

function Preview({ url, alt }: { url: string; alt: string }) {
  const [failed, setFailed] = useState(false)
  return failed ? (
    <p className="text-sm text-gray-500 px-6 text-center">This browser cannot preview this format.</p>
  ) : (
    <Image src={url} alt={alt} fill className="object-contain p-2" unoptimized onError={() => setFailed(true)} />
  )
}

export function ExifViewer() {
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [copied, setCopied] = useState(false)
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set(["other"]))
  const fileInputRef = useRef<HTMLInputElement>(null)
  const latestFile = useRef<File | null>(null)

  const url = photo?.url
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url)
  }, [url])

  const processFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/") && !IMAGE_EXTENSION.test(file.name)) {
      setError("Choose an image file (JPEG, TIFF, HEIC, AVIF or PNG).")
      return
    }

    latestFile.current = file
    setError(null)
    const next = { file, url: URL.createObjectURL(file), exif: null }
    setPhoto(next)

    let exif: ExifData = {}
    let failure: string | null = null
    try {
      exif = await readExif(file)
    } catch (cause) {
      failure = cause instanceof Error && cause.message === "Unknown file format"
        ? "Metadata can only be read from JPEG, TIFF, HEIC, AVIF and PNG files."
        : "This file could not be read. It may be damaged."
    }
    if (latestFile.current !== file) return
    setPhoto({ ...next, exif })
    setError(failure)
  }, [])

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) void processFile(file)
  }

  const handleClear = () => {
    latestFile.current = null
    setPhoto(null)
    setError(null)
  }

  const handleCopy = async () => {
    if (!photo?.exif) return
    try {
      await navigator.clipboard.writeText(toJson(photo.file, photo.exif))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Failed to copy to clipboard")
    }
  }

  const handleExport = () => {
    if (!photo?.exif) return
    const downloadUrl = URL.createObjectURL(new Blob([toJson(photo.file, photo.exif)], { type: "application/json" }))
    const link = document.createElement("a")
    link.href = downloadUrl
    link.download = `${photo.file.name.replace(/\.[^/.]+$/, "")}-exif.json`
    link.click()
    // Revoking in the same tick cancels the download in some browsers.
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
  }

  const toggleSection = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  const sections = photo?.exif ? buildSections(photo.exif) : []
  const coordinates = photo?.exif ? getCoordinates(photo.exif) : null

  return (
    <div
      className="w-full max-w-6xl mx-auto space-y-8"
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true) }}
      onDragLeave={(e) => { if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setIsDragOver(false) }}
      onDrop={handleDrop}
    >
      <div className="text-center space-y-3">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-gray-900">
          EXIF Viewer
        </h1>
        <p className="text-gray-500 max-w-xl mx-auto text-base">
          View embedded metadata from photos: camera settings, GPS location, date and more.
          Your photo is read in this browser and never uploaded.
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.heic,.heif,.avif,.tif,.tiff"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void processFile(file)
          e.target.value = ""
        }}
        className="hidden"
      />

      {!photo ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            "w-full border-2 border-dashed rounded-2xl p-16 transition-colors cursor-pointer bg-white flex flex-col items-center text-center gap-5",
            isDragOver ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-400 hover:bg-gray-50"
          )}
        >
          <span className="p-5 rounded-full bg-primary-50 text-primary-600">
            <UploadSimple className="w-9 h-9" aria-hidden />
          </span>
          <span className="space-y-1.5">
            <span className="block text-xl font-semibold text-gray-900">
              {isDragOver ? "Drop image here" : "Click to choose or drag and drop"}
            </span>
            <span className="block text-sm text-gray-500">JPEG, TIFF, HEIC, AVIF and PNG</span>
          </span>
        </button>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="relative bg-gray-50 aspect-square flex items-center justify-center">
                <Preview key={photo.url} url={photo.url} alt={photo.file.name} />
              </div>
              <div className="p-4 border-t border-gray-100 space-y-1">
                <p className="text-sm font-semibold text-gray-900 truncate" title={photo.file.name}>{photo.file.name}</p>
                <p className="text-xs text-gray-500">
                  {formatFileSize(photo.file.size)}{photo.file.type ? ` · ${photo.file.type}` : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleClear} className="flex-1 gap-2 rounded-xl border-gray-200">
                <X className="w-4 h-4" aria-hidden />
                Clear
              </Button>
              <Button variant="outline" size="sm" onClick={handleCopy} disabled={!photo.exif} className="flex-1 gap-2 rounded-xl border-gray-200">
                {copied ? <Check className="w-4 h-4 text-success-600" aria-hidden /> : <Copy className="w-4 h-4" aria-hidden />}
                {copied ? "Copied!" : "Copy JSON"}
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport} disabled={!photo.exif} className="flex-1 gap-2 rounded-xl border-gray-200">
                <DownloadSimple className="w-4 h-4" aria-hidden />
                Export
              </Button>
            </div>

            {coordinates && (
              <a
                href={`https://www.openstreetmap.org/?mlat=${coordinates.latitude}&mlon=${coordinates.longitude}#map=15/${coordinates.latitude}/${coordinates.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2.5 p-3 rounded-xl bg-primary-50 border border-primary-200 text-primary-700 text-sm font-medium hover:bg-primary-100 transition-colors"
              >
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />
                <span>
                  View on OpenStreetMap
                  <span className="block text-xs font-normal">Opening the map sends these coordinates to openstreetmap.org.</span>
                </span>
              </a>
            )}
          </div>

          <div className="lg:col-span-3 space-y-3" aria-live="polite">
            {!photo.exif && (
              <p className="py-16 text-center text-sm text-gray-500">Reading metadata…</p>
            )}

            {photo.exif && sections.length === 0 && !error && (
              <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center space-y-2">
                <Info className="w-8 h-8 text-gray-400 mx-auto" aria-hidden />
                <p className="text-gray-600 font-medium">No metadata found</p>
                <p className="text-sm text-gray-500">This image does not contain EXIF, XMP or IPTC data.</p>
              </div>
            )}

            {sections.map((section) => {
              const Icon = SECTION_ICONS[section.id]
              const isOpen = !collapsed.has(section.id)
              return (
                <div key={section.id} className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                  <h2>
                    <button
                      type="button"
                      onClick={() => toggleSection(section.id)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-gray-800 font-semibold text-sm">
                        <Icon className="w-4 h-4 text-primary-600" aria-hidden />
                        {section.label}
                        <span className="ml-1 text-xs font-normal text-gray-500 bg-gray-100 rounded-full px-2 py-0.5">
                          {section.fields.length}
                        </span>
                      </span>
                      {isOpen
                        ? <CaretUp className="w-4 h-4 text-gray-400" aria-hidden />
                        : <CaretDown className="w-4 h-4 text-gray-400" aria-hidden />}
                    </button>
                  </h2>

                  {isOpen && (
                    <dl className="border-t border-gray-100 divide-y divide-gray-50">
                      {section.fields.map((field) => (
                        <div key={field.label} className="flex items-start justify-between px-5 py-2.5 gap-4">
                          <dt className="text-xs text-gray-500 shrink-0 pt-0.5 w-36 break-all">{field.label}</dt>
                          <dd className="min-w-0 text-xs text-gray-900 font-medium text-right break-words [overflow-wrap:anywhere]">{field.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-center gap-3 p-4 bg-error-50 border border-error-200 rounded-xl text-error-700 text-sm">
          <Info className="w-4 h-4 shrink-0" aria-hidden />
          {error}
        </div>
      )}
    </div>
  )
}
