"use client"

import { UploadSimple, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { DropzoneRootProps, DropzoneInputProps } from "react-dropzone"

interface PdfUploaderProps {
    isDragActive: boolean
    getRootProps: <T extends DropzoneRootProps>(props?: T) => T
    getInputProps: <T extends DropzoneInputProps>(props?: T) => T
}

export function PdfUploader({ isDragActive, getRootProps, getInputProps }: PdfUploaderProps) {
    return (
        <div className="w-full">
            <div
                {...getRootProps()}
                className={cn(
                    "dropzone relative cursor-pointer px-6 py-12",
                    isDragActive && "border-primary bg-primary-50"
                )}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center justify-center text-center gap-4">
                    <UploadSimple className="size-10 text-primary" weight="duotone"/>
                    <div className="space-y-2">
                        <p className="text-lg font-semibold text-ink">
                            {isDragActive ? "Drop your PDFs here" : "Select PDF files"}
                        </p>
                        <p className="text-gray-600">
                            or drag and drop PDF files here
                        </p>
                    </div>
                    <Button size="lg">
                        <Plus className="w-4 h-4 mr-2"  weight="duotone"/>
                        Select PDF files
                    </Button>
                </div>
            </div>
        </div>
    )
}
