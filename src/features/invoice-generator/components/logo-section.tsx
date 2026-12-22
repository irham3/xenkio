'use client';

import { AddFiles } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import Image from 'next/image';
import { InvoiceData } from '../types';
import { useLogoUpload } from '../hooks/use-logo-upload';
import { UploadSimple, X } from '@phosphor-icons/react/dist/ssr';
import { SectionCard } from './form-fields';

interface LogoSectionProps {
    invoiceData: InvoiceData;
    setLogo: (logo: string | undefined) => void;
}

export function LogoSection({ invoiceData, setLogo }: LogoSectionProps) {
    const uploadLogo = useLogoUpload(setLogo);
    // A file of another type still reaches `readLogo`, which says what is wrong with it.
    const dropzone = useDropzone({
        onDrop: (accepted, rejected) => void uploadLogo(accepted[0] ?? rejected[0]?.file),
        accept: { 'image/*': [] },
        multiple: false,
    });

    return (
        <SectionCard title="Company logo" icon={UploadSimple}>
            {invoiceData.company.logo ? (
                <div className="flex flex-wrap items-center gap-6">
                    <div className="relative">
                        <Image
                            src={invoiceData.company.logo}
                            alt="Company Logo"
                            width={80}
                            height={80}
                            className="panel w-20 h-20 object-contain"
                            unoptimized
                        />
                        <button
                            type="button"
                            onClick={() => setLogo(undefined)}
                            aria-label="Remove logo"
                            className="absolute -right-3 -top-3 size-8 bg-danger text-white rounded-full flex items-center justify-center hover:bg-danger transition-colors cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" weight="bold" />
                        </button>
                    </div>
                    <AddFiles dropzone={dropzone} label="Change logo" />
                </div>
            ) : (
                <div className="space-y-2">
                    <AddFiles dropzone={dropzone} label="Choose a logo" />
                    <p className="text-sm text-gray-600">PNG, JPG, SVG or WebP</p>
                </div>
            )}
        </SectionCard>
    );
}
