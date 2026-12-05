'use client';

import { useState, useCallback, useSyncExternalStore } from 'react';
import { useDropzone } from 'react-dropzone';
import { DocumentUploader } from '@/features/doc-to-md/components/document-uploader';
import { ConversionPanel } from '@/features/doc-to-md/components/conversion-panel';
import { useDocToMd } from '@/features/doc-to-md/hooks/use-doc-to-md';
import { DocFileState, LoadingStrategy } from '@/features/doc-to-md/types';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';

const STRATEGY_KEY = 'docToMdStrategy';

function readStoredStrategy(): LoadingStrategy {
    try {
        return localStorage.getItem(STRATEGY_KEY) === 'lazy' ? 'lazy' : 'preload';
    } catch {
        return 'preload';
    }
}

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
                if (uploadedFile.size > 50 * 1024 * 1024) {
                    toast.error(`File ${uploadedFile.name} is too large. Max size is 50MB.`);
                    continue;
                }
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

    const handleReset = useCallback(() => {
        setFiles([]);
    }, []);

    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        noClick: true,
        noKeyboard: true,
        onDropRejected: (rejections) => {
            toast.error(
                `Could not add ${rejections.length} unsupported ${rejections.length === 1 ? 'file' : 'files'}.`,
            );
        },
        accept: {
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
        },
        maxFiles: 50,
    });

    return (
        <div {...getRootProps()} className="relative w-full space-y-4 outline-none sm:space-y-6">
            <input {...getInputProps()} />

            {isDragActive && files.length > 0 && (
                <div className="absolute inset-0 z-50 rounded-3xl border-2 border-dashed border-primary bg-primary-50/90 flex items-center justify-center">
                    <div className="panel px-6 py-4 flex items-center space-x-3">
                        <svg className="h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                            />
                        </svg>
                        <span className="text-lg font-semibold text-ink">Drop files to add them</span>
                    </div>
                </div>
            )}

            {files.length === 0 ? (
                <DocumentUploader
                    isDragActive={isDragActive}
                    openDialog={open}
                    strategy={strategy}
                    onStrategyChange={handleStrategyChange}
                />
            ) : (
                <ConversionPanel
                    files={files}
                    setFiles={setFiles}
                    engineStatus={engineStatus}
                    engineError={engineError}
                    convertFile={convertFile}
                    onReset={handleReset}
                    onAddFiles={open}
                />
            )}

            <p className="text-center text-sm text-gray-600">
                Powered by{' '}
                <a
                    href="https://github.com/microsoft/markitdown"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                    Microsoft MarkItDown
                </a>
            </p>
        </div>
    );
}
