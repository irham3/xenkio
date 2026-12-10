'use client';

import { UploadSimple, FileText } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DocumentUploaderProps {
    isDragActive: boolean;
    openDialog: () => void;
}

export function DocumentUploader({ isDragActive, openDialog }: DocumentUploaderProps) {
    return (
        <div className="w-full space-y-4">
            <div
                onClick={openDialog}
                className={cn('dropzone cursor-pointer px-6 py-12', isDragActive && 'border-primary bg-primary-50')}
            >
                <div className="flex flex-col items-center justify-center text-center gap-4">
                    <UploadSimple className="size-10 text-brand" weight="bold" />
                    <div className="space-y-2">
                        <h2 className="text-lg font-semibold text-ink">
                            {isDragActive ? 'Drop your document here' : 'Select document to convert'}
                        </h2>
                        <p className="text-sm text-gray-600">PDF, DOCX, XLSX, PPTX, HTML, CSV and more</p>
                    </div>
                    {/* The click bubbles to the drop area, which opens the file dialog once. */}
                    <Button size="lg" type="button">
                        <FileText className="w-4 h-4 mr-2" weight="bold" />
                        Choose file
                    </Button>
                </div>
            </div>

        </div>
    );
}
