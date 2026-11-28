"use client"

import { UploadSimple, FileText } from '@phosphor-icons/react/dist/ssr';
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
                className={cn("dropzone cursor-pointer px-6 py-12", isDragActive && "border-primary bg-primary-50")}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center justify-center text-center gap-4">
                    <UploadSimple className="size-10 text-primary" weight="duotone" aria-hidden="true"/>
                    <div className="space-y-2">
                        <h2 className="text-lg font-semibold text-ink">
                            {isDragActive ? "Drop your PDF here" : "Select PDF file to convert"}
                        </h2>
                        <p className="text-gray-600">
                            or drag and drop your PDF document here
                        </p>
                    </div>
                    <Button size="lg">
                        <FileText className="w-4 h-4 mr-2"  weight="duotone"/>
                        Choose PDF file
                    </Button>
                </div>
            </div>
        </div>
    )
}
