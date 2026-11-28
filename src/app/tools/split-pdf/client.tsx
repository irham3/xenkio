"use client"

import { useState, useCallback, useEffect } from "react"
import { useDropzone } from "react-dropzone"
import { toast } from "sonner"
import { PdfUploader } from "@/features/split-pdf/components/pdf-uploader"
import { SplitSettings } from "@/features/split-pdf/components/split-settings"
import { useSplitPdf } from "@/features/split-pdf/hooks/use-split-pdf"
import { PdfFile, SplitOptions } from "@/features/split-pdf/types"
import { describeLoadError, downloadBlob, pdfBlob } from "@/features/merge-pdf/lib/pdf-utils"
import JSZip from "jszip"

export function SplitPdfClient() {
    const [pdfFile, setPdfFile] = useState<PdfFile | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const { loadPdf, splitPdf, isProcessing, progress } = useSplitPdf()

    // Frees the pdf.js document when the file is removed or the page is left.
    useEffect(() => () => { void pdfFile?.preview?.loadingTask.destroy() }, [pdfFile])

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const file = acceptedFiles[0]
        if (!file) return

        setIsLoading(true)
        try {
            setPdfFile(await loadPdf(file));
        } catch (error) {
            console.error(error);
            toast.error(`Could not open ${file.name}: ${describeLoadError(error)}.`);
        } finally {
            setIsLoading(false)
        }
    }, [loadPdf]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        onDropRejected: () => toast.error('Drop a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
        disabled: isLoading
    });

    const handleReset = () => {
        setPdfFile(null);
    }

    const handleSplit = async (options: SplitOptions) => {
        if (!pdfFile) return;

        try {
            const parts = await splitPdf(pdfFile, options);
            const baseName = pdfFile.name.replace(/\.pdf$/i, '');

            if (parts.length === 1) {
                const suffix = options.mode === 'custom' ? 'extracted' : 'split';
                downloadBlob(pdfBlob(parts[0].bytes), `${baseName}-${suffix}.pdf`);
            } else {
                const zip = new JSZip();
                const used = new Set<string>();
                for (const { label, bytes } of parts) {
                    // Repeated ranges would otherwise overwrite each other in the archive.
                    let name = `${baseName}-${label}`;
                    for (let copy = 2; used.has(name); copy++) name = `${baseName}-${label}-${copy}`;
                    used.add(name);
                    zip.file(`${name}.pdf`, bytes);
                }
                downloadBlob(await zip.generateAsync({ type: "blob" }), `${baseName}-split.zip`);
            }

            if (options.mode === 'fixed_size') {
                const oversized = parts.filter((part) => part.bytes.byteLength > options.limitBytes).length;
                if (oversized > 0) {
                    toast.warning(`${oversized} part${oversized === 1 ? " is" : "s are"} over the limit because a single page is larger than it.`);
                }
            }
        } catch (error) {
            console.error("Split failed:", error);
            toast.error("Failed to split this PDF.");
        }
    };

    if (!pdfFile) {
        return (
            <div>
                <PdfUploader
                    isDragActive={isDragActive}
                    isLoading={isLoading}
                    getRootProps={getRootProps}
                    getInputProps={getInputProps}
                />

                <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-3">
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Select and extract</h2>
                        <p className="text-sm leading-relaxed">Visually select specific pages from your PDF and extract them into a new document instantly.</p>
                    </section>
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Split by ranges</h2>
                        <p className="text-sm leading-relaxed">Split your PDF into multiple files based on page ranges (e.g. 1-5, 6-10).</p>
                    </section>
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Private</h2>
                        <p className="text-sm leading-relaxed">Your files are processed locally in your browser and never uploaded to any server.</p>
                    </section>
                </div>
            </div>
        )
    }

    return (
        <SplitSettings
            key={pdfFile.id}
            pdf={pdfFile}
            onReset={handleReset}
            onSplit={handleSplit}
            isProcessing={isProcessing}
            progress={progress}
        />
    )
}
