'use client';

import { useRef } from 'react';
import { toast } from 'sonner';
import { readLogo } from '../lib/logo';

export function useLogoUpload(setLogo: (logo: string | undefined) => void) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const uploadLogo = async (file: File | undefined) => {
        if (!file) return;
        try {
            setLogo(await readLogo(file));
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Could not read the logo');
        }
    };

    const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        // Cleared so that picking the same file again fires another change event.
        e.target.value = '';
        void uploadLogo(file);
    };

    const handleLogoDrop = (e: React.DragEvent) => {
        e.preventDefault();
        void uploadLogo(e.dataTransfer.files[0]);
    };

    return { fileInputRef, handleLogoChange, handleLogoDrop };
}
