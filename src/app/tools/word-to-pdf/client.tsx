"use client"

import { useState, useCallback } from "react"
import { useDropzone } from "react-dropzone"
import { toast } from "sonner"
import { WordUploader } from "@/features/word-to-pdf/components/word-uploader"
import { WordProcess } from "@/features/word-to-pdf/components/word-process"
import { useWordToPdf } from "@/features/word-to-pdf/hooks/use-word-to-pdf"
import { WordFile } from "@/features/word-to-pdf/types"

export function WordToPdfClient() {
    const [wordFile, setWordFile] = useState<WordFile | null>(null)
    const { convertToPdf, printDocument, isPreparingPrint, reset, status, progress, error, pdfBlob } = useWordToPdf()

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const file = acceptedFiles[0]
        if (!file) return

        if (/\.doc$/i.test(file.name)) {
            toast.error('Old .doc files are not supported. Open it in your word processor and save it as .docx.')
            return
        }

        if (!/\.docx$/i.test(file.name)) {
            toast.error('Please upload a Word document (.docx)')
            return
        }

        setWordFile({
            file,
            name: file.name,
            size: file.size
        })
    }, [])

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        onDropRejected: () => toast.error('Please upload a single Word document (.docx)'),
        accept: {
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
            'application/msword': ['.doc']
        },
        maxFiles: 1
    })

    const handleReset = useCallback(() => {
        setWordFile(null)
        reset()
    }, [reset])

    const handleConvert = useCallback(() => {
        if (wordFile) {
            convertToPdf(wordFile)
        }
    }, [wordFile, convertToPdf])

    const handlePrint = useCallback(() => {
        if (wordFile) {
            printDocument(wordFile)
        }
    }, [wordFile, printDocument])

    const handleDownload = useCallback(() => {
        if (pdfBlob && wordFile) {
            const url = URL.createObjectURL(pdfBlob)
            const a = document.createElement('a')
            a.href = url
            a.download = wordFile.name.replace(/\.docx$/i, '') + '.pdf'
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            setTimeout(() => URL.revokeObjectURL(url), 0)
        }
    }, [pdfBlob, wordFile])

    if (wordFile) {
        return (
            <div>
                <WordProcess
                    file={wordFile}
                    status={status}
                    progress={progress}
                    error={error}
                    onConvert={handleConvert}
                    onReset={handleReset}
                    onDownload={handleDownload}
                    onPrint={handlePrint}
                    isPreparingPrint={isPreparingPrint}
                />
            </div>
        )
    }

    return (
        <div>
            <WordUploader
                isDragActive={isDragActive}
                getRootProps={getRootProps}
                getInputProps={getInputProps}
            />

            <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-3">
                <section className="space-y-2">
                    <h2 className="text-lg font-semibold tracking-tight text-ink">In your browser</h2>
                    <p className="text-sm leading-relaxed">Convert Word documents to PDF directly in your browser. No queue and no upload.</p>
                </section>
                <section className="space-y-2">
                    <h2 className="text-lg font-semibold tracking-tight text-ink">Preserves layout</h2>
                    <p className="text-sm leading-relaxed">Keeps formatting, images, tables and page size. Fonts missing from your device are substituted, so line breaks can differ from Word.</p>
                </section>
                <section className="space-y-2">
                    <h2 className="text-lg font-semibold tracking-tight text-ink">Files stay local</h2>
                    <p className="text-sm leading-relaxed">Your files are processed locally on your device. We never upload or store your documents.</p>
                </section>
            </div>

            <section className="mt-10 space-y-5 border-t border-gray-200 pt-8">
                <div className="space-y-2">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">How to convert Word to PDF</h2>
                    <p>Follow these steps to turn your DOCX files into PDFs</p>
                </div>

                <ol className="grid gap-6 md:grid-cols-3">
                    {[
                        { step: "1", title: "Upload Word file", desc: "Drag and drop your DOCX file into the box above." },
                        { step: "2", title: "Convert to PDF", desc: "Click 'Convert to PDF' and wait for the conversion to finish." },
                        { step: "3", title: "Download", desc: "Save the PDF to your device." }
                    ].map((item) => (
                        <li key={item.step} className="flex gap-4">
                            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-washi-deep font-mono text-sm text-ink">{item.step}</span>
                            <div className="space-y-1">
                                <h3 className="font-semibold text-ink">{item.title}</h3>
                                <p className="text-sm leading-relaxed">{item.desc}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>
        </div>
    )
}
