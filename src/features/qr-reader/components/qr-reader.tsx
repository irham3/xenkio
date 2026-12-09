'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BatchList } from '@/components/tools/batch-list';
import { useLeaveGuard } from '@/lib/leave-guard';
import { QrImageResultView } from './qr-image-result';
import { QrReaderResult } from '../types';
import { useQrReader } from '../hooks/use-qr-reader';
import { QrUploader } from './qr-uploader';
import { QrScanner } from './qr-scanner';
import { QrResult } from './qr-result';
import { Button } from '@/components/ui/button';
import { Camera, UploadSimple } from '@phosphor-icons/react/dist/ssr';

export function QrReader() {
    const { items, add, remove, retry, cancelOne, cancelAll, clear, isBusy } = useQrReader();
    const [cameraResult, setCameraResult] = useState<QrReaderResult | null>(null);
    const [mode, setMode] = useState<'upload' | 'camera' | null>(null);
    useLeaveGuard(isBusy, cancelAll);

    // Paste images (Ctrl/Cmd+V) anywhere on the page to scan them.
    useEffect(() => {
        if (cameraResult) return;
        const onPaste = (e: ClipboardEvent) => {
            const clipboardItems = Array.from(e.clipboardData?.items ?? []);
            const files = clipboardItems
                .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
                .flatMap((item) => item.getAsFile() ?? []);
            if (files.length === 0) {
                if (clipboardItems.some((item) => item.kind === 'file')) toast.error('Pasted file is not an image.');
                return;
            }
            e.preventDefault();
            setMode('upload');
            add(files);
        };
        document.addEventListener('paste', onPaste);
        return () => document.removeEventListener('paste', onPaste);
    }, [cameraResult, add]);

    const handleCameraScan = (data: string) => {
        setCameraResult({ data, timestamp: Date.now() });
        setMode(null);
    };

    const leaveUpload = () => {
        clear();
        setMode(null);
    };

    return (
        <div className="w-full space-y-8">
            {!cameraResult ? (
                <div className="max-w-3xl mx-auto space-y-6">
                    {/* Mode Selector */}
                    {!mode && (
                        <div className="grid sm:grid-cols-2 gap-4">
                            <button
                                type="button"
                                onClick={() => setMode('camera')}
                                className="dropzone p-8 cursor-pointer text-center space-y-4"
                            >
                                <Camera weight="bold" className="mx-auto h-8 w-8 text-brand" />
                                <span className="block font-semibold text-ink">Scan with camera</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setMode('upload')}
                                className="dropzone p-8 cursor-pointer text-center space-y-4"
                            >
                                <UploadSimple className="mx-auto h-8 w-8 text-brand" weight="bold" />
                                <div className="space-y-1">
                                    <span className="block font-semibold text-ink">Upload images</span>
                                    <p className="text-sm text-gray-600">Saved file, screenshot or paste</p>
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
                            <QrUploader onUpload={add} compact={items.length > 0} />
                            <div className="flex justify-center">
                                <Button
                                    variant="ghost"
                                    onClick={leaveUpload}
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
                    result={cameraResult}
                    onClear={() => setCameraResult(null)}
                    onRescan={() => setCameraResult(null)}
                />
            )}

            {!cameraResult && mode === 'upload' && (
                <BatchList
                    items={items}
                    renderDone={(item) => item.result && <QrImageResultView result={item.result} />}
                    onRemove={remove}
                    onRetry={retry}
                    onCancel={cancelOne}
                    onClear={clear}
                />
            )}
        </div>
    );
}
