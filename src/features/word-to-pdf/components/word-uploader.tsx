"use client"

import { FileText, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { DropzoneRootProps, DropzoneInputProps } from "react-dropzone"

interface WordUploaderProps {
    isDragActive: boolean
    getRootProps: <T extends DropzoneRootProps>(props?: T) => T
    getInputProps: <T extends DropzoneInputProps>(props?: T) => T
}

export function WordUploader({ isDragActive, getRootProps, getInputProps }: WordUploaderProps) {
    return (
        <div className="w-full">
            <div
                {...getRootProps()}
                className={cn("dropzone cursor-pointer px-6 py-12", isDragActive && "border-primary bg-primary-50")}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center justify-center text-center gap-4">
                    <FileText className="size-10 text-primary" weight="duotone"/>
                    <div className="space-y-2">
                        <p className="text-lg font-semibold text-ink">
                            {isDragActive ? "Drop your Word file here" : "Select Word file"}
                        </p>
                        <p className="text-gray-600">
                            or drag and drop Word file here to convert
                        </p>
                        <p className="pt-2 text-xs text-gray-600">
                            Supports .docx. Save old .doc files as .docx first.
                        </p>
                    </div>
                    <Button size="lg" type="button">
                        <Plus className="w-4 h-4 mr-2"  weight="duotone"/>
                        Select Word file
                    </Button>
                </div>
            </div>
        </div>
    )
}
