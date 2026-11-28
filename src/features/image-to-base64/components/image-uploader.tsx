
"use client"

import { FileImage, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useDropzone } from "react-dropzone"
import { toast } from "sonner"
import { MAX_FILE_SIZE, SUPPORTED_IMAGE_TYPES } from "../constants"

interface ImageUploaderProps {
    onUpload: (file: File) => void;
    isProcessing: boolean;
}

export function ImageUploader({ onUpload, isProcessing }: ImageUploaderProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (acceptedFiles, rejectedFiles) => {
            if (acceptedFiles.length > 0) {
                onUpload(acceptedFiles[0]);
            } else if (rejectedFiles.length > 0) {
                const tooLarge = rejectedFiles[0].errors.some((e) => e.code === "file-too-large");
                toast.error(tooLarge ? "Image is larger than 10 MB" : "Unsupported file type");
            }
        },
        accept: Object.fromEntries(SUPPORTED_IMAGE_TYPES.map((type) => [type, []])),
        maxSize: MAX_FILE_SIZE,
        multiple: false,
        disabled: isProcessing
    });

    return (
        <div className="w-full max-w-3xl mx-auto">
            <div
                {...getRootProps()}
                className={cn(
                    "dropzone cursor-pointer p-8 sm:p-12",
                    isDragActive && "border-primary bg-primary-50"
                )}
            >
                <input {...getInputProps()} aria-label="Upload image" />
                <div className="flex flex-col items-center justify-center gap-4 text-center">
                    <div className={cn(
                        "flex h-20 w-20 items-center justify-center rounded-2xl bg-primary-50"
                    )}>
                        <FileImage className={cn(
                            "w-10 h-10 transition-colors",
                            isDragActive ? "text-primary-600" : "text-primary-500"
                        )} />
                    </div>
                    <div className="space-y-2">
                        <p className="text-xl font-semibold text-ink">
                            {isDragActive ? "Drop your image here" : "Select Image"}
                        </p>
                        <p className="text-sm text-gray-600 max-w-xs mx-auto">
                            Drag and drop your image here to convert it to Base64 instantly (max 10 MB)
                        </p>
                        <div className="flex flex-wrap justify-center gap-2 pt-2">
                            <span className="px-2 py-1 bg-gray-100 font-mono text-xs text-gray-600 rounded">PNG</span>
                            <span className="px-2 py-1 bg-gray-100 font-mono text-xs text-gray-600 rounded">JPG</span>
                            <span className="px-2 py-1 bg-gray-100 font-mono text-xs text-gray-600 rounded">WEBP</span>
                            <span className="px-2 py-1 bg-gray-100 font-mono text-xs text-gray-600 rounded">SVG</span>
                        </div>
                    </div>
                    <Button
                        size="lg"
                        className="cursor-pointer"
                        type="button"
                        disabled={isProcessing}
                    >
                        <Plus className="w-4 h-4 mr-2"  weight="duotone"/>
                        {isProcessing ? "Processing..." : "Choose Image"}
                    </Button>
                </div>
            </div>
        </div>
    )
}
