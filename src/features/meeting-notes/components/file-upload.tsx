'use client';

import { AddFiles } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { formatDownloadSize } from '@/lib/downloads/format';

interface FileUploadProps {
    file: File | null;
    onChoose: (file: File | null) => void;
    /** Whether the models a file needs are saved. */
    ready: boolean;
    onTranscribe: (file: File) => void;
}

/** A meeting that was already recorded, as audio or video. It waits here until the models are saved. */
export function FileUpload({ file, onChoose, ready, onTranscribe }: FileUploadProps) {
    const dropzone = useDropzone({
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
            {file ? (
                <p className="text-sm break-all text-gray-700">
                    <span className="font-medium text-ink">{file.name}</span>,{' '}
                    <span className="font-mono">{formatDownloadSize(file.size)}</span>
                </p>
            ) : (
                <p className="text-sm text-gray-600">MP3, M4A, WAV, MP4, MOV, WebM and more. It stays on your device</p>
            )}
            <AddFiles dropzone={dropzone} label={file ? 'Choose another file' : 'Choose audio or video'} />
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
