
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
                    <FileImage className="h-8 w-8 text-primary" />
                    <div className="space-y-2">
                        <p className="text-xl font-semibold text-ink">
                            {isDragActive ? "Drop your image here" : "Select an image"}
                        </p>
                        <p className="text-sm text-gray-600">PNG, JPG, WebP, GIF, SVG, BMP or ICO, up to 10 MB</p>
                    </div>
                    <Button
                        size="lg"
                        className="cursor-pointer"
                        type="button"
                        disabled={isProcessing}
                    >
                        <Plus className="w-4 h-4 mr-2"  weight="duotone"/>
                        {isProcessing ? "Processing..." : "Choose image"}
                    </Button>
                </div>
            </div>
        </div>
    )
}
