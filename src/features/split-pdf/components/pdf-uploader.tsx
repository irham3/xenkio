"use client"

import { UploadSimple, Plus, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { DropzoneRootProps, DropzoneInputProps } from "react-dropzone"

interface PdfUploaderProps {
    isDragActive: boolean
    isLoading: boolean
    getRootProps: <T extends DropzoneRootProps>(props?: T) => T
    getInputProps: <T extends DropzoneInputProps>(props?: T) => T
}

export function PdfUploader({ isDragActive, isLoading, getRootProps, getInputProps }: PdfUploaderProps) {
    return (
        <div className="w-full max-w-4xl mx-auto">
            <div
                {...getRootProps()}
                className={cn(
                    "relative border-2 border-dashed rounded-2xl p-16 transition-all duration-300 cursor-pointer",
                    isDragActive
                        ? "border-primary-500 bg-primary-50"
                        : "border-gray-300 hover:border-primary-400 hover:bg-gray-50"
                )}
            >
                <input {...getInputProps()} />
                {isLoading && (
                    <div role="status" className="absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-2xl bg-white/90 text-gray-700">
                        <SpinnerGap className="w-6 h-6 animate-spin text-primary-600" />
                        Reading PDF...
                    </div>
                )}
                <div className="flex flex-col items-center justify-center text-center space-y-6">
                    <div className={cn(
                        "w-20 h-20 rounded-2xl flex items-center justify-center transition-all",
                        isDragActive ? "bg-primary-100" : "bg-gray-100"
                    )}>
                        <UploadSimple className={cn(
                            "w-10 h-10 transition-colors",
                            isDragActive ? "text-primary-600" : "text-gray-400"
                        )}  weight="duotone"/>
                    </div>
                    <div className="space-y-2">
                        <p className="text-xl font-semibold text-gray-900">
                            {isDragActive ? "Drop your PDF here" : "Select PDF file"}
                        </p>
                        <p className="text-gray-500">
                            or drag and drop PDF file here to split
                        </p>
                    </div>
                    <Button size="lg" className="mt-4" type="button">
                        <Plus className="w-4 h-4 mr-2"  weight="duotone"/>
                        Select PDF file
                    </Button>
                </div>
            </div>
        </div>
    )
}
