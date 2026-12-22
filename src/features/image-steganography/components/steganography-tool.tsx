'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { SteganographyScene } from './steganography-scene';
import { useCallback } from 'react';
import { useSteganography } from '../hooks/use-steganography';
import { useDropzone, type FileRejection } from '@/lib/file-drop';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { DownloadSimple, Copy } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import Image from 'next/image';

export function SteganographyTool() {
    const {
        mode,
        setMode,
        selectedFile,
        selectedImageUrl,
        message,
        setMessage,
        outputImageUrl,
        decodedMessage,
        isProcessing,
        capacity,
        handleFileSelect,
        handleProcess,
        reset,
    } = useSteganography();

    const onDrop = useCallback(
        (acceptedFiles: File[], rejected: FileRejection[]) => {
            if (acceptedFiles.length > 0) {
                handleFileSelect(acceptedFiles[0]);
            } else if (rejected.length > 0) {
                toast.error('Please choose a single PNG, JPG or WebP image');
            }
        },
        [handleFileSelect],
    );

    const messageBytes = new TextEncoder().encode(message).length;
    const overCapacity = capacity !== null && messageBytes > capacity;

    const dropzone = useDropzone({
        onDrop,
        accept: {
            'image/png': ['.png'],
            // We recommend PNG for lossless, but jpg can be used as input source (though it will be converted to PNG)
            'image/jpeg': ['.jpg', '.jpeg'],
            'image/webp': ['.webp'],
        },
        maxFiles: 1,
    });

    const handleDownload = () => {
        if (outputImageUrl) {
            const link = document.createElement('a');
            link.href = outputImageUrl;
            const base = selectedFile?.name.replace(/\.[^/.]+$/, '') || 'image';
            link.download = `${base}-hidden.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const handleCopy = async () => {
        if (!decodedMessage) return;
        try {
            await navigator.clipboard.writeText(decodedMessage);
            toast.success('Message copied to clipboard');
        } catch {
            toast.error('Could not copy to clipboard');
        }
    };

    return (
        <div className="space-y-6">
            <Tabs
                value={mode}
                onValueChange={(v) => {
                    reset();
                    setMode(v === 'decode' ? 'decode' : 'encode');
                }}
            >
                <TabsList>
                    <TabsTrigger value="encode">Hide message</TabsTrigger>
                    <TabsTrigger value="decode">Reveal message</TabsTrigger>
                </TabsList>
            </Tabs>

            {selectedFile ? (
                <div className="grid items-start gap-x-10 gap-y-8 min-[60rem]:grid-cols-2">
                    <div className="min-w-0 space-y-4">
                        <div className="relative aspect-video">
                            {selectedImageUrl && (
                                <Image
                                    src={selectedImageUrl}
                                    alt={`Selected image ${selectedFile.name}`}
                                    fill
                                    className="object-contain"
                                    unoptimized
                                />
                            )}
                        </div>
                        <AddFiles dropzone={dropzone} label="Choose another image" inputId="steg-upload" />
                    </div>

                    <div className="min-w-0 space-y-5">
                        {mode === 'encode' && (
                            <div className="space-y-2">
                                <Label htmlFor="steg-message" className="text-lg font-semibold text-ink">
                                    Secret message
                                </Label>
                                <Textarea
                                    id="steg-message"
                                    aria-invalid={overCapacity}
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    placeholder="Message to hide"
                                    className="min-h-40 text-base"
                                />
                                <p className={cn(overCapacity ? 'text-error-600' : 'text-gray-600')} aria-live="polite">
                                    {capacity !== null
                                        ? `${messageBytes.toLocaleString()} / ${capacity.toLocaleString()} bytes`
                                        : `${messageBytes.toLocaleString()} bytes`}
                                    {overCapacity && ' (too long for this image)'}
                                </p>
                            </div>
                        )}

                        <button
                            type="button"
                            className={outputImageUrl || decodedMessage ? 'btn-secondary' : 'btn-primary'}
                            onClick={() => handleProcess()}
                            disabled={(mode === 'encode' && (!message || overCapacity)) || isProcessing}
                        >
                            {isProcessing
                                ? 'Processing…'
                                : mode === 'encode'
                                  ? 'Hide message in image'
                                  : 'Reveal hidden message'}
                        </button>

                        {mode === 'encode' && outputImageUrl && (
                            <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                                <p role="status" className="text-xl font-semibold text-ink">
                                    Message hidden
                                </p>
                                <div className="relative aspect-video">
                                    <Image
                                        src={outputImageUrl}
                                        alt="Image with the hidden message"
                                        fill
                                        className="object-contain"
                                        unoptimized
                                    />
                                </div>
                                <button type="button" className="btn-primary" onClick={handleDownload}>
                                    <DownloadSimple className="size-4" weight="bold" /> Download image
                                </button>
                                <p className="text-gray-600">
                                    Keep this PNG: converting, resizing or compressing it destroys the message. The
                                    message is hidden, not encrypted
                                </p>
                            </div>
                        )}

                        {mode === 'decode' && decodedMessage && (
                            <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                                <h2 role="status" className="text-xl font-semibold text-ink">
                                    Hidden message
                                </h2>
                                <p className="max-h-80 overflow-auto font-mono break-words whitespace-pre-wrap text-ink">
                                    {decodedMessage}
                                </p>
                                <button type="button" className="btn-primary" onClick={handleCopy}>
                                    <Copy className="size-4" weight="bold" /> Copy message
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <StartSheet
                    dropzone={dropzone}
                    title={mode === 'encode' ? 'Drop an image to hide a message in' : 'Drop the image with the message'}
                    hint={
                        mode === 'encode'
                            ? 'PNG, JPG or WebP. You save the result as a PNG'
                            : 'The PNG that holds the message. It stays on this device'
                    }
                    action="Choose an image"
                    inputId="steg-upload"
                    scene={<SteganographyScene />}
                    onFiles={([file]) => handleFileSelect(file)}
                    sample={mode === 'encode' ? { label: 'Try a NASA photo', files: ['photo'] } : undefined}
                />
            )}
        </div>
    );
}
