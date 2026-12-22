'use client';

import { toast } from 'sonner';
import { readLogo } from '../lib/logo';

export function useLogoUpload(setLogo: (logo: string | undefined) => void) {
    return async (file: File | undefined) => {
        if (!file) return;
        try {
            setLogo(await readLogo(file));
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Could not read the logo');
        }
    };
}
