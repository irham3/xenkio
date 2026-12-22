'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import { StartSheet } from '@/components/tools/start-sheet';
import { WordToPdfScene } from '@/features/word-to-pdf/components/word-to-pdf-scene';
import { WordProcess } from '@/features/word-to-pdf/components/word-process';
import { useWordToPdf } from '@/features/word-to-pdf/hooks/use-word-to-pdf';
import { WordFile } from '@/features/word-to-pdf/types';

export function WordToPdfClient() {
    const [wordFile, setWordFile] = useState<WordFile | null>(null);
    const { convertToPdf, printDocument, isPreparingPrint, reset, status, progress, error, pdfBlob } = useWordToPdf();

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (!file) return;

        if (/\.doc$/i.test(file.name)) {
            toast.error('Old .doc files are not supported. Open it in your word processor and save it as .docx.');
            return;
        }

        if (!/\.docx$/i.test(file.name)) {
            toast.error('Please upload a Word document (.docx)');
            return;
        }

        setWordFile({
            file,
            name: file.name,
            size: file.size,
        });
    }, []);

    const dropzone = useDropzone({
        onDrop,
        onDropRejected: () => toast.error('Please upload a single Word document (.docx)'),
        accept: {
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
            'application/msword': ['.doc'],
        },
        maxFiles: 1,
    });

    const handleReset = useCallback(() => {
        setWordFile(null);
        reset();
    }, [reset]);

    const handleConvert = useCallback(() => {
        if (wordFile) {
            convertToPdf(wordFile);
        }
    }, [wordFile, convertToPdf]);

    const handlePrint = useCallback(() => {
        if (wordFile) {
            printDocument(wordFile);
        }
    }, [wordFile, printDocument]);

    const handleDownload = useCallback(() => {
        if (pdfBlob && wordFile) {
            const url = URL.createObjectURL(pdfBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = wordFile.name.replace(/\.docx$/i, '') + '.pdf';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 30_000);
        }
    }, [pdfBlob, wordFile]);

    if (wordFile) {
        return (
            <div>
                <WordProcess
                    file={wordFile}
                    status={status}
                    progress={progress}
                    error={error}
                    onConvert={handleConvert}
                    onReset={handleReset}
                    onDownload={handleDownload}
                    onPrint={handlePrint}
                    isPreparingPrint={isPreparingPrint}
                />
            </div>
        );
    }

    return (
        <div>
            <StartSheet
                dropzone={dropzone}
                title="Drop a Word file here"
                hint=".docx only. Save old .doc files as .docx first"
                action="Choose a Word file"
                onFiles={onDrop}
                scene={<WordToPdfScene />}
            />

            <div className="mt-12 grid gap-10 border-t border-gray-200 pt-8 lg:grid-cols-2">
                <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">What carries over</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                        <li>Formatting, images, tables and page size are kept.</li>
                        <li>Fonts missing from your device are substituted, so line breaks can differ from Word.</li>
                        <li>Old .doc files and password-protected documents are not supported.</li>
                    </ul>
                </div>
                <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Two kinds of PDF</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                        <li>
                            <strong className="font-semibold text-ink">Convert to PDF</strong> downloads each page as a
                            picture with selectable, searchable text. Latin, Greek and Cyrillic text can be selected;
                            other scripts show but cannot.
                        </li>
                        <li>
                            <strong className="font-semibold text-ink">Print or save as PDF</strong> opens the print
                            dialog, where saving as PDF gives sharper text. Headers and footers may not repeat there.
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    );
}
