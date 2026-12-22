'use client';

import { AddFiles } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import Image from 'next/image';
import { InvoiceData } from '../types';
import { useLogoUpload } from '../hooks/use-logo-upload';
import { Section } from './form-fields';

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
        <Section title="Company logo">
            {invoiceData.company.logo ? (
                <div className="flex flex-wrap items-center gap-6">
                    <div>
                        <Image
                            src={invoiceData.company.logo}
                            alt="Company Logo"
                            width={80}
                            height={80}
                            className="theme-fixed h-20 w-20 bg-white object-contain shadow-[0_6px_16px_var(--color-shade)]"
                            unoptimized
                        />
                    </div>
                    <button type="button" onClick={() => setLogo(undefined)} className="link-action">
                        Remove logo
                    </button>
                    <AddFiles dropzone={dropzone} label="Change logo" />
                </div>
            ) : (
                <div className="space-y-2">
                    <AddFiles dropzone={dropzone} label="Choose a logo" />
                    <p className="text-gray-600">PNG, JPG, SVG or WebP</p>
                </div>
            )}
        </Section>
    );
}
