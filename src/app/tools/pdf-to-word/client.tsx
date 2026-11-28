"use client"

import { useState, useCallback } from "react"
import { useDropzone } from "react-dropzone"
import { PDFDocument } from "pdf-lib"
import { PdfUploader } from "@/features/pdf-to-word/components/pdf-uploader"
import { ConversionPanel } from "@/features/pdf-to-word/components/conversion-panel"
import { usePdfToWord } from "@/features/pdf-to-word/hooks/use-pdf-to-word"
import { PdfFile } from "@/features/pdf-to-word/types"

export function PdfToWordClient() {
    const [pdfFile, setPdfFile] = useState<PdfFile | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)

    const {
        convertToWord,
        downloadResult,
        status,
        progress,
        error,
        result,
        reset
    } = usePdfToWord()

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const file = acceptedFiles[0]
        if (!file) return

        setLoadError(null)

        // Some systems report no MIME type, so the extension counts too.
        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
            setLoadError('Please upload a valid PDF file')
            return
        }

        try {
            const arrayBuffer = await file.arrayBuffer()
            const pdfDoc = await PDFDocument.load(arrayBuffer)

            setPdfFile({
                file,
                name: file.name,
                size: file.size,
                pageCount: pdfDoc.getPageCount(),
                arrayBuffer
            })
            reset()
        } catch (err) {
            console.error('Error loading PDF:', err)
            setLoadError('Failed to load PDF. The file may be corrupted or password-protected.')
        }
    }, [reset])

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        onDropRejected: () => setLoadError('Please upload a single PDF file'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false
    })

    const handleReset = () => {
        setPdfFile(null)
        setLoadError(null)
        reset()
    }

    const handleConvert = (ocrLanguages: string | null) => {
        if (pdfFile) {
            convertToWord(pdfFile, ocrLanguages)
        }
    }

    if (!pdfFile) {
        return (
            <div>
                <PdfUploader
                    isDragActive={isDragActive}
                    getRootProps={getRootProps}
                    getInputProps={getInputProps}
                />

                {loadError && (
                    <div role="alert" className="mt-4">
                        <div className="p-4 bg-error-50 border border-error-500/20 rounded-xl text-center">
                            <p className="text-sm text-error-600">{loadError}</p>
                        </div>
                    </div>
                )}

                <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-3">
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Style preservation</h2>
                        <p className="text-sm leading-relaxed"><strong>Bold</strong>, <em>italic</em>, font names, font sizes and tables are carried over to Word.</p>
                    </section>
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">OCR for scans</h2>
                        <p className="text-sm leading-relaxed">Turn on OCR to read scanned pages in English, Indonesian and other languages.</p>
                    </section>
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Files stay local</h2>
                        <p className="text-sm leading-relaxed">Conversion runs in your browser and your file is never uploaded. The converter itself is downloaded on first use.</p>
                    </section>
                </div>
            </div>
        )
    }

    return (
        <div>
            <ConversionPanel
                file={pdfFile}
                status={status}
                progress={progress}
                error={error}
                result={result}
                onConvert={handleConvert}
                onDownload={downloadResult}
                onReset={handleReset}
            />
        </div>
    )
}
