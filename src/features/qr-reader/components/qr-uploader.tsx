"use client"

import { QrCode } from '@phosphor-icons/react/dist/ssr';
import { cn } from "@/lib/utils"
import { useDropzone } from "react-dropzone"
import { toast } from "sonner"

interface QrUploaderProps {
    onUpload: (file: File) => void;
    isScanning: boolean;
}

export function QrUploader({ onUpload, isScanning }: QrUploaderProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (acceptedFiles) => {
            if (acceptedFiles.length > 0) {
                onUpload(acceptedFiles[0]);
            }
        },
        onDropRejected: () => toast.error('Please choose a PNG, JPG, WEBP, GIF or BMP image.'),
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp']
        },
        multiple: false,
        disabled: isScanning
    });

    return (
        <div
            {...getRootProps({ 'aria-label': 'Upload QR code image', 'aria-busy': isScanning })}
            className={cn(
                "dropzone cursor-pointer p-8 sm:p-12",
                isDragActive && "border-primary bg-primary-50"
            )}
        >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center justify-center text-center space-y-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50">
                    <QrCode className={cn(
                        "w-8 h-8 transition-colors",
                        isDragActive ? "text-primary-600" : "text-primary-500"
                    )} />
                </div>
                <div className="space-y-1">
                    <p className="text-lg font-semibold text-ink">
                        {isDragActive ? "Drop image here" : "Upload QR Image"}
                    </p>
                    <p className="text-sm text-gray-600 max-w-xs mx-auto">
                        Drag and drop a QR code image here, click to select a file, or paste a screenshot
                    </p>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs text-gray-600 pt-2">
                    <span className="px-2 py-0.5 bg-gray-100 rounded">PNG</span>
                    <span className="px-2 py-0.5 bg-gray-100 rounded">JPG</span>
                    <span className="px-2 py-0.5 bg-gray-100 rounded">WEBP</span>
                </div>
            </div>
        </div>
    )
}
