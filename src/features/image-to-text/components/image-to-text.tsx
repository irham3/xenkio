'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ImageToTextScene } from './image-to-text-scene';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { Copy, Check, DownloadSimple } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { BatchList } from '@/components/tools/batch-list';
import { Label } from '@/components/ui/label';
import { OCR_LANGUAGES } from '@/features/pdf-to-word/utils/ocr';
import { DownloadRows } from '@/components/tools/download-rows';
import { downloadAll } from '@/lib/batch-download';
import { ocrDownloadId } from '@/lib/downloads';
import { useLeaveGuard } from '@/lib/leave-guard';
import { useImageToText, type OcrText } from '../hooks/use-image-to-text';

const textName = (file: File) => `${file.name.replace(/\.[^/.]+$/, '')}.txt`;
const textBlob = (text: string) => new Blob([text], { type: 'text/plain;charset=utf-8' });

function TextResult({ file, result }: { file: File; result: OcrText }) {
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(result.text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    if (!result.text) return <span className="text-xs text-gray-600">No text found in this image</span>;
    return (
        <div className="min-w-0 flex-1 space-y-2">
            <p className="line-clamp-3 whitespace-pre-line text-xs text-gray-700">{result.text}</p>
            <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => void copy()}>
                    {copied ? (
                        <Check weight="bold" className="mr-1.5 h-4 w-4" aria-hidden />
                    ) : (
                        <Copy weight="bold" className="mr-1.5 h-4 w-4" aria-hidden />
                    )}
                    {copied ? 'Copied' : 'Copy text'}
                </Button>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void downloadAll([{ name: textName(file), blob: textBlob(result.text) }], '')}
                >
                    <DownloadSimple weight="bold" className="mr-1.5 h-4 w-4" aria-hidden />
                    Download .txt
                </Button>
            </div>
        </div>
    );
}

export function ImageToText() {
    const { items, add, remove, retry, cancelOne, cancelAll, clear, isBusy, language, setLanguage } = useImageToText();
    useLeaveGuard(isBusy, cancelAll);

    const onDrop = useCallback((accepted: File[]) => add(accepted), [add]);
    const dropzone = useDropzone({
        onDrop,
        multiple: true,
        accept: { 'image/*': [] },
    });

    const downloadEvery = () =>
        downloadAll(
            items.flatMap((item) =>
                item.status === 'done' && item.result?.text
                    ? [{ name: textName(item.file), blob: textBlob(item.result.text) }]
                    : [],
            ),
            'image-text.zip',
        );

    const languagePicker = (
        <div className="space-y-2">
            <Label htmlFor="ocr-language" className="text-sm font-semibold text-ink">
                Language in the image
            </Label>
            <select
                id="ocr-language"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                className="h-10 w-full rounded-lg border border-gray-200 bg-surface px-3 text-sm text-ink"
            >
                {OCR_LANGUAGES.map(({ value, label }) => (
                    <option key={value} value={value}>
                        {label}
                    </option>
                ))}
            </select>
            <DownloadRows ids={[ocrDownloadId(language)]} compact />
            <p className="text-[11px] text-gray-600">
                Each language is a separate download. Images added before it is saved are read afterwards
            </p>
        </div>
    );

    if (items.length === 0) {
        return (
            <div className="space-y-6">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop photos or screenshots here"
                    hint="Any picture with text in it. It is read on this device"
                    action="Choose images"
                    inputLabel="Choose images to read"
                    scene={<ImageToTextScene />}
                    onFiles={add}
                />
                <div className="max-w-md">{languagePicker}</div>
            </div>
        );
    }

    return (
        <div className="panel overflow-hidden">
            <div className="grid gap-0 lg:grid-cols-5">
                <div className="space-y-5 border-b border-gray-100 bg-surface p-5 lg:col-span-2 lg:border-b-0 lg:border-r lg:p-6">
                    <AddFiles dropzone={dropzone} label="Add more images" />
                    {languagePicker}
                </div>
                <div className="flex min-h-[360px] flex-col bg-gray-50/50 p-5 lg:col-span-3 lg:p-6">
                    <h2 className="text-sm font-semibold text-ink">Text found</h2>
                    <p className="mt-1 mb-3 text-sm text-gray-600">
                        Check the text against the image. For equations, use{' '}
                        <Link href="/tools/math-ocr" className="font-medium text-brand underline underline-offset-4">
                            Math OCR
                        </Link>
                        .
                    </p>
                    <BatchList
                        items={items}
                        renderDone={(item) => item.result && <TextResult file={item.file} result={item.result} />}
                        onRemove={remove}
                        onRetry={retry}
                        onCancel={cancelOne}
                        onClear={clear}
                        onDownloadAll={() => void downloadEvery()}
                        downloadAllLabel="Download all (ZIP)"
                    />
                </div>
            </div>
        </div>
    );
}
