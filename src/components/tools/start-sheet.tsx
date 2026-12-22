'use client';

import { Plus } from '@phosphor-icons/react/dist/ssr';
import { useState, type ReactNode } from 'react';
import type { DropzoneState } from 'react-dropzone';
import { toast } from 'sonner';
import { DriveLinkImport } from '@/components/shared/drive-link-import';
import { loadSample, type SampleName } from '@/lib/samples';
import { cn } from '@/lib/utils';

interface StartSheetProps {
    /** The whole result of `useDropzone`. The sheet itself takes the drop. */
    dropzone: DropzoneState;
    /** What to do, naming the thing: "Drop a photo here". */
    title: string;
    /** Accepted formats and any limit. */
    hint: ReactNode;
    /** The one main button: "Choose a photo". */
    action: string;
    /** A small picture of what this tool does, made of the pieces in `start-scene`. */
    scene: ReactNode;
    /** Files that arrive without the file dialog: samples and Drive imports. */
    onFiles: (files: File[]) => void;
    sample?: { label: string; files: SampleName[] };
    /** Size limit for a Drive file, or false where a Drive link makes no sense. */
    drive?: { maxBytes?: number } | false;
    disabled?: boolean;
    inputId?: string;
    inputLabel?: string;
    /** Other ways to begin, such as a camera, beside the sample. */
    children?: ReactNode;
}

/** Where a file tool begins: what it takes on the left, what it does on the right. */
export function StartSheet({
    dropzone,
    title,
    hint,
    action,
    scene,
    onFiles,
    sample,
    drive = {},
    disabled = false,
    inputId,
    inputLabel,
    children,
}: StartSheetProps) {
    const { getRootProps, getInputProps, isDragActive, open } = dropzone;
    const [loading, setLoading] = useState(false);

    const trySample = async (files: SampleName[]) => {
        setLoading(true);
        try {
            onFiles(await Promise.all(files.map(loadSample)));
        } catch {
            toast.error('The sample did not load. Check your connection and try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            // The button opens the file dialog. A click anywhere else on the sheet, such as in the Drive form, must not.
            {...getRootProps({ onClick: (event) => event.stopPropagation(), tabIndex: -1 })}
            className={cn('start-sheet', isDragActive && 'start-sheet-over')}
        >
            <input {...getInputProps({ id: inputId, 'aria-label': inputLabel ?? action })} />
            <div className="flex flex-col items-start justify-center gap-4 py-4 md:py-8 md:pl-4">
                <h2 className="text-[1.75rem] leading-[1.1] font-semibold tracking-tight text-balance text-ink sm:text-[2.25rem]">
                    {isDragActive ? 'Let go to add it' : title}
                </h2>
                <p className="max-w-[36ch] text-lg text-pretty text-gray-700">{hint}</p>
                <button type="button" onClick={open} disabled={disabled} className="btn-primary min-h-12 px-6">
                    <Plus aria-hidden="true" weight="bold" className="size-4" />
                    {action}
                </button>
                <div className="flex w-full flex-wrap gap-x-5">
                    {sample && (
                        <button
                            type="button"
                            disabled={disabled || loading}
                            onClick={() => void trySample(sample.files)}
                            className="link-action"
                        >
                            {loading ? 'Opening the sample' : sample.label}
                        </button>
                    )}
                    {children}
                    {drive && (
                        <DriveLinkImport
                            maxBytes={drive.maxBytes}
                            disabled={disabled}
                            onFile={(file) => onFiles([file])}
                        />
                    )}
                </div>
            </div>
            <div
                aria-hidden="true"
                onClick={disabled ? undefined : open}
                className={cn('start-scene', !disabled && 'cursor-pointer')}
            >
                {scene}
            </div>
        </div>
    );
}

interface AddFilesProps {
    dropzone: DropzoneState;
    /** "Add more videos" or "Choose another photo". */
    label: string;
    disabled?: boolean;
    inputId?: string;
    /** Takes files from Drive too, for tools that hold several files. */
    drive?: { onFiles: (files: File[]) => void; maxBytes?: number };
}

/** The slim way back to the file dialog once a tool has files. It takes a drop too. */
export function AddFiles({ dropzone, label, disabled = false, inputId, drive }: AddFilesProps) {
    const { getRootProps, getInputProps, isDragActive, open } = dropzone;
    return (
        <div
            {...getRootProps({ onClick: (event) => event.stopPropagation(), tabIndex: -1 })}
            className={cn(
                'start-sheet flex w-fit max-w-full flex-wrap items-center gap-x-5',
                isDragActive && 'start-sheet-over',
            )}
        >
            <input {...getInputProps({ id: inputId, 'aria-label': label })} />
            <button type="button" onClick={open} disabled={disabled} className="btn-secondary">
                <Plus aria-hidden="true" weight="bold" className="size-4" />
                {isDragActive ? 'Let go to add it' : label}
            </button>
            {drive && (
                <DriveLinkImport
                    maxBytes={drive.maxBytes}
                    disabled={disabled}
                    onFile={(file) => drive.onFiles([file])}
                />
            )}
        </div>
    );
}
