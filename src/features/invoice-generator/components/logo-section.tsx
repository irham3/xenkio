'use client';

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
    const { fileInputRef, handleLogoChange, handleLogoDrop } = useLogoUpload(setLogo);

    return (
        <SectionCard title="Company logo" icon={UploadSimple}>
            <div onDragOver={(e) => e.preventDefault()} onDrop={handleLogoDrop}>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
                {invoiceData.company.logo ? (
                    <div className="flex items-center gap-4">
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
                                onClick={() => setLogo(undefined)}
                                aria-label="Remove logo"
                                className="absolute -right-3 -top-3 size-8 bg-danger text-white rounded-full flex items-center justify-center hover:bg-danger transition-colors cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" weight="bold" />
                            </button>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-ink">Logo uploaded</p>
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="min-h-11 cursor-pointer text-sm text-brand underline-offset-4 hover:underline"
                            >
                                Change logo
                            </button>
                        </div>
                    </div>
                ) : (
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="dropzone group w-full cursor-pointer px-4 py-8"
                    >
                        <UploadSimple
                            className="w-8 h-8 mx-auto text-gray-500 group-hover:text-brand mb-2"
                            weight="bold"
                        />
                        <p className="text-sm font-medium text-gray-600 group-hover:text-brand">
                            Drop an image or click to upload
                        </p>
                        <p className="text-xs text-gray-500 mt-1">PNG, JPG, SVG or WebP</p>
                    </button>
                )}
            </div>
        </SectionCard>
    );
}
