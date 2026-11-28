"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { useQrReader } from "../hooks/use-qr-reader"
import { QrUploader } from "./qr-uploader"
import { QrScanner } from "./qr-scanner"
import { QrResult } from "./qr-result"
import { Button } from "@/components/ui/button"
import { Camera, UploadSimple, WarningCircle } from '@phosphor-icons/react/dist/ssr';

export function QrReader() {
    const { result, isScanning, error, scanImage, clearResult, setResult } = useQrReader();
    const [mode, setMode] = useState<'upload' | 'camera' | null>(null);

    // Paste an image (Ctrl/Cmd+V) anywhere on the page to scan it.
    useEffect(() => {
        if (result) return;
        const onPaste = (e: ClipboardEvent) => {
            const items = Array.from(e.clipboardData?.items ?? []);
            const file = items.find((item) => item.kind === 'file' && item.type.startsWith('image/'))?.getAsFile();
            if (!file) {
                if (items.some((item) => item.kind === 'file')) toast.error('Pasted file is not an image.');
                return;
            }
            e.preventDefault();
            setMode('upload');
            scanImage(file);
        };
        document.addEventListener('paste', onPaste);
        return () => document.removeEventListener('paste', onPaste);
    }, [result, scanImage]);

    const handleCameraScan = (data: string) => {
        setResult({
            data,
            type: 'camera',
            timestamp: Date.now()
        });
        setMode(null);
    };

    return (
        <div className="w-full space-y-8">
            {error && (mode === 'upload' || !mode) && (
                <div role="alert" className="max-w-3xl mx-auto p-4 bg-error-50 rounded-2xl flex items-center gap-3 text-error-600">
                    <WarningCircle className="w-5 h-5 shrink-0"  weight="duotone"/>
                    <p className="text-sm font-medium">{error}</p>
                </div>
            )}

            {!result ? (
                <div className="max-w-3xl mx-auto space-y-6">
                    {/* Mode Selector */}
                    {!mode && (
                        <div className="grid sm:grid-cols-2 gap-4">
                            <button
                                type="button"
                                onClick={() => setMode('camera')}
                                className="dropzone p-8 cursor-pointer text-center space-y-4"
                            >
                                <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto">
                                    <Camera className="w-8 h-8 text-primary-600" />
                                </div>
                                <div className="space-y-1">
                                    <span className="block font-semibold text-ink">Scan with Camera</span>
                                    <p className="text-sm text-gray-600">Enable camera to scan codes in real-time</p>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setMode('upload')}
                                className="dropzone p-8 cursor-pointer text-center space-y-4"
                            >
                                <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto">
                                    <UploadSimple className="w-8 h-8 text-primary-600"  weight="duotone"/>
                                </div>
                                <div className="space-y-1">
                                    <span className="block font-semibold text-ink">Upload Image</span>
                                    <p className="text-sm text-gray-600">Scan QR codes from saved images or screenshots, or paste one</p>
                                </div>
                            </button>
                        </div>
                    )}

                    {mode === 'camera' && (
                        <div className="space-y-6">
                            <QrScanner onScan={handleCameraScan} onClose={() => setMode(null)} />
                            <div className="flex justify-center">
                                <Button
                                    variant="ghost"
                                    onClick={() => setMode(null)}
                                    className="text-gray-600 hover:text-ink cursor-pointer"
                                >
                                    Cancel and go back
                                </Button>
                            </div>
                        </div>
                    )}

                    {mode === 'upload' && (
                        <div className="space-y-6">
                            <QrUploader onUpload={scanImage} isScanning={isScanning} />
                            <div className="flex justify-center">
                                <Button
                                    variant="ghost"
                                    onClick={() => setMode(null)}
                                    className="text-gray-600 hover:text-ink cursor-pointer"
                                >
                                    Cancel and go back
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <QrResult
                    result={result}
                    onClear={clearResult}
                    onRescan={() => {
                        clearResult();
                        setMode(null);
                    }}
                />
            )}
        </div>
    );
}
