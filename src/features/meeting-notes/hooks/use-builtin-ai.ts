'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { builtinAvailability, downloadBuiltin, type BuiltinAvailability } from '../lib/builtin-ai';

export interface BuiltinAI {
    availability: BuiltinAvailability | 'checking';
    /** Set while a download started here is running. */
    percent: number | null;
    download: () => void;
}

/** Whether the browser's built-in AI can write notes in this language. */
export function useBuiltinAI(code: string): BuiltinAI {
    const [checked, setChecked] = useState<{ code: string; availability: BuiltinAvailability } | null>(null);
    const [percent, setPercent] = useState<number | null>(null);
    // Counts finished downloads, to check again after one.
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let current = true;
        void builtinAvailability(code).then((availability) => {
            if (current) setChecked({ code, availability });
        });
        return () => {
            current = false;
        };
    }, [code, attempt]);

    const download = () => {
        setPercent(0);
        downloadBuiltin(code, setPercent)
            .catch((error: unknown) =>
                toast.error('Chrome could not download its model', {
                    description: error instanceof Error ? error.message : String(error),
                }),
            )
            .finally(() => {
                setPercent(null);
                setAttempt((count) => count + 1);
            });
    };

    return { availability: checked?.code === code ? checked.availability : 'checking', percent, download };
}
