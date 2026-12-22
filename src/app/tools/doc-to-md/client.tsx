'use client';

import { useState, useCallback, useSyncExternalStore } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { DocToMdScene } from '@/features/doc-to-md/components/doc-to-md-scene';
import { ConversionPanel } from '@/features/doc-to-md/components/conversion-panel';
import { ConverterChoice } from '@/features/doc-to-md/components/converter-choice';
import { useDocToMd } from '@/features/doc-to-md/hooks/use-doc-to-md';
import { DocFileState, LoadingStrategy } from '@/features/doc-to-md/types';
import { StartSheet } from '@/components/tools/start-sheet';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { v4 as uuidv4 } from 'uuid';

const STRATEGY_KEY = 'docToMdStrategy';

function readStoredStrategy(): LoadingStrategy {
    try {
        return localStorage.getItem(STRATEGY_KEY) === 'lazy' ? 'lazy' : 'preload';
    } catch {
        return 'preload';
    }
}

const ACCEPT = {
    // PDF
    'application/pdf': ['.pdf'],
    // Microsoft Office (modern)
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    // Microsoft Office (legacy)
    'application/msword': ['.doc'],
    'application/vnd.ms-excel': ['.xls'],
    'application/vnd.ms-powerpoint': ['.ppt'],
    // Web / text formats
    'text/html': ['.html', '.htm'],
    'text/csv': ['.csv'],
    'text/plain': ['.txt', '.rst', '.log', '.md'],
    'text/markdown': ['.md'],
    'application/json': ['.json'],
    'application/xml': ['.xml'],
    'text/xml': ['.xml'],
    // Rich text
    'application/rtf': ['.rtf'],
    // E-book
    'application/epub+zip': ['.epub'],
    // Archive
    'application/zip': ['.zip'],
    // Outlook
    'application/vnd.ms-outlook': ['.msg'],
};

const subscribeToNothing = () => () => {};

export function DocToMdClient() {
    const [files, setFiles] = useState<DocFileState[]>([]);
    // The server snapshot keeps hydration consistent; the stored choice applies right after.
    const storedStrategy = useSyncExternalStore<LoadingStrategy>(
        subscribeToNothing,
        readStoredStrategy,
        () => 'preload',
    );
    const [chosenStrategy, setChosenStrategy] = useState<LoadingStrategy | null>(null);
    const strategy = chosenStrategy ?? storedStrategy;

    const handleStrategyChange = (newStrategy: LoadingStrategy) => {
        setChosenStrategy(newStrategy);
        try {
            localStorage.setItem(STRATEGY_KEY, newStrategy);
        } catch {
            // Storage is blocked: the choice lasts for this visit only.
        }
    };

    const { engineStatus, engineError, convertFile } = useDocToMd(strategy);

    const onDrop = useCallback((acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            const newFiles: DocFileState[] = [];
            for (const uploadedFile of acceptedFiles) {
                newFiles.push({
                    id: uuidv4(),
                    file: uploadedFile,
                    name: uploadedFile.name,
                    size: uploadedFile.size,
                    status: 'pending',
                });
            }
            if (newFiles.length > 0) {
                setFiles((prev) => [...prev, ...newFiles]);
            }
        }
    }, []);

    const dropzone = useDropzone({
        onDrop,
        noClick: true,
        noKeyboard: true,
        onDropRejected: (rejections) => {
            toast.error(
                `Could not add ${rejections.length} unsupported ${rejections.length === 1 ? 'file' : 'files'}.`,
            );
        },
        accept: ACCEPT,
    });

    const { getRootProps, getInputProps, isDragActive } = dropzone;
    const adder = useDropzone({ onDrop, accept: ACCEPT });
    const shell = cn(
        'w-full space-y-6 outline-none',
        isDragActive && files.length > 0 && 'ring-2 ring-primary ring-offset-4',
    );

    return (
        // With no files the start sheet is the drop area; with files the whole tool is.
        <div {...(files.length > 0 ? getRootProps({ className: shell }) : { className: shell })}>
            {files.length > 0 && <input {...getInputProps()} />}

            {files.length === 0 ? (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a document here"
                    hint="PDF, DOCX, XLSX, PPTX, HTML, CSV and more"
                    action="Choose a file"
                    onFiles={onDrop}
                    sample={{ label: 'Try a sample contract', files: ['contract'] }}
                    scene={<DocToMdScene />}
                />
            ) : (
                <ConversionPanel
                    files={files}
                    setFiles={setFiles}
                    engineStatus={engineStatus}
                    engineError={engineError}
                    convertFile={convertFile}
                    adder={adder}
                    onAddFromDrive={onDrop}
                />
            )}

            <ConverterChoice strategy={strategy} onStrategyChange={handleStrategyChange} />

            <p className="text-gray-600">
                Powered by{' '}
                <a
                    href="https://github.com/microsoft/markitdown"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-brand underline-offset-4 hover:underline"
                >
                    Microsoft MarkItDown
                </a>
            </p>
        </div>
    );
}
