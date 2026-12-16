'use client';

import { useDropzone } from '@/lib/file-drop';
import { UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { formatDownloadSize } from '@/lib/downloads/format';
import { cn } from '@/lib/utils';

interface FileUploadProps {
    file: File | null;
    onChoose: (file: File | null) => void;
    /** Whether the models a file needs are saved. */
    ready: boolean;
    onTranscribe: (file: File) => void;
}

/** A meeting that was already recorded, as audio or video. It waits here until the models are saved. */
export function FileUpload({ file, onChoose, ready, onTranscribe }: FileUploadProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        accept: {
            'audio/*': ['.mp3', '.m4a', '.wav', '.ogg', '.opus', '.flac', '.aac'],
            'video/*': ['.mp4', '.m4v', '.mov', '.webm', '.mkv'],
        },
        multiple: false,
        onDropAccepted: ([accepted]) => onChoose(accepted),
        onDropRejected: () => toast.error('Please choose one audio or video file.'),
    });

    return (
        <div className="space-y-3 border-t border-dashed border-gray-200 pt-5">
            <h3 className="text-sm font-semibold text-ink">Already have a recording?</h3>
            <div
                {...getRootProps({
                    className: cn('dropzone cursor-pointer px-4 py-6', isDragActive && 'border-primary bg-primary-50'),
                    role: 'button',
                    'aria-label': 'Choose an audio or video file',
                })}
            >
                <input {...getInputProps({ 'aria-label': 'Audio or video recording of a meeting' })} />
                <div className="flex flex-col items-center gap-2 text-center">
                    <UploadSimple className="size-6 text-brand" weight="bold" />
                    <p className="text-sm font-medium break-all text-ink">
                        {file ? file.name : isDragActive ? 'Drop the file here' : 'Choose audio or video'}
                    </p>
                    <p className="text-sm text-gray-600">
                        {file ? (
                            <>
                                <span className="font-mono">{formatDownloadSize(file.size)}</span> · Click to change
                            </>
                        ) : (
                            'Drop it here or click. MP3, M4A, WAV, MP4, MOV, WebM and more. It stays on your device.'
                        )}
                    </p>
                </div>
            </div>
            {file && (
                <div className="flex flex-col gap-2">
                    <Button size="lg" onClick={() => onTranscribe(file)} disabled={!ready}>
                        Transcribe this file
                    </Button>
                    {!ready && <p className="text-sm text-gray-600">Download the models above first.</p>}
                    <Button variant="outline" onClick={() => onChoose(null)}>
                        Remove file
                    </Button>
                </div>
            )}
        </div>
    );
}
