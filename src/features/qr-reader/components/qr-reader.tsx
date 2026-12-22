'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BatchList } from '@/components/tools/batch-list';
import { useLeaveGuard } from '@/lib/leave-guard';
import { QrImageResultView, QrPicture } from './qr-image-result';
import { QrReaderResult } from '../types';
import { useQrReader } from '../hooks/use-qr-reader';
import { QrUploader } from './qr-uploader';
import { QrScanner } from './qr-scanner';
import { QrResult } from './qr-result';

export function QrReader() {
    const { items, add, remove, retry, cancelOne, cancelAll, isBusy } = useQrReader();
    const [cameraResult, setCameraResult] = useState<QrReaderResult | null>(null);
    const [scanning, setScanning] = useState(false);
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
            setScanning(false);
            add(files);
        };
        document.addEventListener('paste', onPaste);
        return () => document.removeEventListener('paste', onPaste);
    }, [cameraResult, add]);

    const handleCameraScan = (data: string) => {
        setCameraResult({ data, timestamp: Date.now() });
        setScanning(false);
    };

    return (
        <div className="w-full space-y-8">
            {!cameraResult ? (
                <div className="space-y-6">
                    {scanning ? (
                        <div className="max-w-3xl mx-auto space-y-6">
                            <QrScanner onScan={handleCameraScan} onClose={() => setScanning(false)} />
                            <div className="flex justify-center">
                                <button type="button" onClick={() => setScanning(false)} className="link-action">
                                    Cancel and go back
                                </button>
                            </div>
                        </div>
                    ) : (
                        items.length === 0 && <QrUploader onUpload={add} onCamera={() => setScanning(true)} />
                    )}
                </div>
            ) : (
                <QrResult result={cameraResult} onRescan={() => setCameraResult(null)} />
            )}

            {!cameraResult && !scanning && items.length > 0 && (
                <div className="space-y-6">
                    {items.length === 1 && items[0].status === 'done' && items[0].result ? (
                        <QrPicture file={items[0].file} result={items[0].result} />
                    ) : (
                        <BatchList
                            items={items}
                            renderDone={(item) => item.result && <QrImageResultView result={item.result} />}
                            onRemove={remove}
                            onRetry={retry}
                            onCancel={cancelOne}
                        />
                    )}
                    <QrUploader onUpload={add} compact onCamera={() => setScanning(true)} />
                </div>
            )}
        </div>
    );
}
