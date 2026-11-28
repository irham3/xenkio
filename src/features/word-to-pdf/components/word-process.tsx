"use client"

import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { FileText, DownloadSimple, ArrowsCounterClockwise, WarningCircle, CheckCircle, ArrowRight, Printer } from '@phosphor-icons/react/dist/ssr';
import { WordFile, ConversionStatus } from "../types"
import { motion } from "motion/react"

interface WordProcessProps {
    file: WordFile
    status: ConversionStatus
    progress: number
    error: string | null
    onConvert: () => void
    onReset: () => void
    onDownload: () => void
    onPrint: () => void
    isPreparingPrint: boolean
}

export function WordProcess({
    file,
    status,
    progress,
    error,
    onConvert,
    onReset,
    onDownload,
    onPrint,
    isPreparingPrint
}: WordProcessProps) {
    return (
        <div className="panel mx-auto w-full max-w-2xl p-5 sm:p-8">
            <div className="flex flex-col items-center text-center space-y-6">

                {/* File Info */}
                <div className="flex w-full items-center gap-3 border-b border-gray-200 pb-4">
                    <FileText className="size-8 shrink-0 text-primary" weight="duotone"/>
                    <div className="flex-1 text-left min-w-0">
                        <h2 className="truncate font-semibold text-ink">{file.name}</h2>
                        <p className="font-mono text-sm text-gray-600">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    {status === 'idle' && (
                        <Button variant="ghost" size="icon" onClick={onReset} className="text-gray-500 hover:text-red-500" aria-label="Choose a different file" title="Choose a different file">
                            <ArrowsCounterClockwise className="w-4 h-4" />
                        </Button>
                    )}
                </div>

                {/* Status: Idle */}
                {status === 'idle' && (
                    <div className="w-full space-y-4">
                        <div className="text-sm text-gray-600">
                            Ready to convert <strong>{file.name}</strong> to PDF.
                        </div>
                        <Button
                            onClick={onConvert}
                            size="lg"
                            className="h-12 w-full text-base"
                        >
                            Convert to PDF
                            <ArrowRight className="w-4 h-4 ml-2"  weight="duotone"/>
                        </Button>
                        <Button
                            onClick={onPrint}
                            disabled={isPreparingPrint}
                            variant="outline"
                            size="lg"
                            className="w-full h-12 text-base"
                        >
                            <Printer className="w-4 h-4 mr-2" weight="duotone"/>
                            {isPreparingPrint ? 'Preparing...' : 'Print or save as PDF'}
                        </Button>
                        <p className="text-xs text-gray-600">
                            Convert creates a download made of page images. Choose &quot;Save as PDF&quot; in the print dialog to keep text selectable.
                        </p>
                    </div>
                )}

                {/* Status: Processing */}
                {status === 'processing' && (
                    <div className="w-full space-y-4" role="status">
                        <div className="space-y-2">
                            <div className="flex justify-between text-sm font-medium">
                                <span className="text-primary">Converting...</span>
                                <span className="text-gray-600">{progress}%</span>
                            </div>
                            <Progress value={progress} className="h-2" aria-label="Conversion progress" />
                        </div>
                        <p className="text-sm text-gray-600">
                            Rendering the document page by page...
                        </p>
                    </div>
                )}

                {/* Status: Completed */}
                {status === 'completed' && (
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="w-full space-y-6"
                    >
                        <div className="flex flex-col items-center justify-center p-6 bg-success-50 rounded-2xl border border-success-100 space-y-3">
                            <CheckCircle className="size-12 text-success-600" weight="duotone"/>
                            <h3 className="text-lg font-semibold text-success-700">Conversion successful</h3>
                            <p className="text-sm text-success-700">Your PDF is ready for download</p>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Button variant="outline" onClick={onReset} className="h-12">
                                Convert another
                            </Button>
                            <Button onClick={onDownload} className="h-12">
                                <DownloadSimple className="w-4 h-4 mr-2"  weight="duotone"/>
                                Download PDF
                            </Button>
                        </div>
                    </motion.div>
                )}

                {/* Status: Error */}
                {status === 'error' && (
                    <div className="w-full space-y-4">
                        <div role="alert" className="flex items-start gap-3 p-4 bg-red-50 rounded-xl border border-red-100 text-left">
                            <WarningCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5"  weight="duotone"/>
                            <div>
                                <h3 className="font-semibold text-red-700">Conversion failed</h3>
                                <p className="text-sm text-red-600 mt-1">{error}</p>
                            </div>
                        </div>
                        <Button onClick={onReset} variant="outline" className="w-full">
                            Try again
                        </Button>
                    </div>
                )}

            </div>
        </div>
    )
}
