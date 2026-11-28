import { useDropzone } from 'react-dropzone';
import { FileText, Plus } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { motion } from 'motion/react';
import { toast } from 'sonner';

interface PdfDropperProps {
    onFileSelect: (file: File) => void;
}

export function PdfDropper({ onFileSelect }: PdfDropperProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (acceptedFiles: File[]) => {
            if (acceptedFiles.length > 0) onFileSelect(acceptedFiles[0]);
        },
        onDropRejected: () => toast.error('Please choose a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        maxFiles: 1,
        multiple: false
    });

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full"
        >
            <div
                {...getRootProps()}
                className={cn("dropzone cursor-pointer px-6 py-12", isDragActive && "border-primary bg-primary-50")}
            >
                <input {...getInputProps()} />

                <div className="flex flex-col items-center justify-center text-center gap-4">
                    <FileText className="size-10 text-primary" weight="duotone" aria-hidden="true"/>

                    <div className="space-y-2">
                        <p className="text-lg font-semibold text-ink">
                            {isDragActive ? "Drop your PDF here" : "Select PDF file"}
                        </p>
                        <p className="text-gray-600">
                            or drag and drop PDF file here
                        </p>
                    </div>

                    <Button size="lg">
                        <Plus className="w-5 h-5 mr-2"  weight="duotone"/>
                        Select PDF file
                    </Button>
                </div>
            </div>
        </motion.div>
    );
}
