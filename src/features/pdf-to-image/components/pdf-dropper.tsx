import { useDropzone } from 'react-dropzone';
import { FileText, Plus } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { motion } from 'motion/react';

interface PdfDropperProps {
    onFilesSelect: (files: File[]) => void;
}

export function PdfDropper({ onFilesSelect }: PdfDropperProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: onFilesSelect,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: true,
    });

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
            <div
                {...getRootProps()}
                className={cn('dropzone cursor-pointer px-6 py-12', isDragActive && 'border-primary bg-primary-50')}
            >
                <input {...getInputProps()} />

                <div className="flex flex-col items-center justify-center text-center gap-4">
                    <FileText className="size-10 text-brand" weight="duotone" aria-hidden="true" />

                    <div className="space-y-2">
                        <p className="text-lg font-semibold text-ink">
                            {isDragActive ? 'Drop your PDFs here' : 'Select PDF files'}
                        </p>
                        <p className="text-gray-600">or drag and drop as many PDFs as you like</p>
                    </div>

                    <Button size="lg">
                        <Plus className="w-5 h-5 mr-2" weight="duotone" />
                        Select PDF files
                    </Button>
                </div>
            </div>
        </motion.div>
    );
}
