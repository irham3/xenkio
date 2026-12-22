'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ImageToTextScene } from './image-to-text-scene';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { Copy, Check, DownloadSimple } from '@phosphor-icons/react';
import { toast } from 'sonner';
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

    if (!result.text) return <span className="text-gray-600">No text found in this image</span>;
    return (
        <div className="min-w-0 flex-1 space-y-2">
            <p className="line-clamp-3 whitespace-pre-line text-gray-700">{result.text}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-1">
                <button type="button" className="link-action" onClick={() => void copy()}>
                    {copied ? (
                        <Check weight="bold" className="size-4" aria-hidden />
                    ) : (
                        <Copy weight="bold" className="size-4" aria-hidden />
                    )}
                    {copied ? 'Copied' : 'Copy text'}
                </button>
                <button
                    type="button"
                    className="link-action"
                    onClick={() => void downloadAll([{ name: textName(file), blob: textBlob(result.text) }], '')}
                >
                    <DownloadSimple weight="bold" className="size-4" aria-hidden />
                    Download .txt
                </button>
            </div>
        </div>
    );
}

export function ImageToText() {
    const { items, add, remove, retry, cancelOne, cancelAll, isBusy, language, setLanguage } = useImageToText();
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
            <Label htmlFor="ocr-language" className="text-base font-medium text-ink">
                Language in the image
            </Label>
            <select
                id="ocr-language"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                className="field h-11 w-full px-3"
            >
                {OCR_LANGUAGES.map(({ value, label }) => (
                    <option key={value} value={value}>
                        {label}
                    </option>
                ))}
            </select>
            <DownloadRows ids={[ocrDownloadId(language)]} compact />
            <p className="text-[0.9375rem] text-gray-600">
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
        <div className="grid items-start gap-x-10 gap-y-8 min-[60rem]:grid-cols-[19rem_minmax(0,1fr)]">
            <div className="min-w-0 space-y-5">
                <AddFiles dropzone={dropzone} label="Add more images" />
                {languagePicker}
            </div>
            <div className="min-w-0 space-y-3">
                <h2 className="text-xl font-semibold text-ink">Text found</h2>
                <p className="text-gray-600">
                    Check the text against the image. For equations, use{' '}
                    <Link href="/tools/math-ocr" className="link-action">
                        Math OCR
                    </Link>
                </p>
                <BatchList
                    items={items}
                    renderDone={(item) => item.result && <TextResult file={item.file} result={item.result} />}
                    onRemove={remove}
                    onRetry={retry}
                    onCancel={cancelOne}
                    onDownloadAll={() => void downloadEvery()}
                    downloadAllLabel="Download all (ZIP)"
                />
            </div>
        </div>
    );
}
