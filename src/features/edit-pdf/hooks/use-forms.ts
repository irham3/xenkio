import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { LoadedPdf } from '@/features/sign-pdf/placement';
import type { PageRef } from '../types';
import { readFields, type FormField, type FormValue } from '../lib/forms';

/** The fillable fields of the page on screen, and what the user has typed into them. */
export function useForms(sources: LoadedPdf[], currentRef: PageRef | undefined, turn: number) {
    const [byPage, setByPage] = useState<Record<string, FormField[]>>({});
    const [values, setValues] = useState<Record<string, FormValue>>({});

    const id = currentRef ? `${currentRef.key}:${turn}` : '';
    // Only pages of the open file carry its form; pages taken from another file do not.
    const wanted = currentRef && !currentRef.blank && currentRef.source === 0 && !(id in byPage);
    useEffect(() => {
        if (!wanted || !currentRef) return;
        let cancelled = false;
        const store = (list: FormField[]) => setByPage((all) => ({ ...all, [id]: list }));
        sources[0].doc
            .getPage(currentRef.index + 1)
            .then((page) => readFields(page, turn))
            .then((list) => {
                if (!cancelled) store(list);
            })
            .catch((cause: unknown) => {
                console.error(cause);
                if (!cancelled) {
                    store([]);
                    toast.error('The form fields on this page could not be read.');
                }
            });
        return () => {
            cancelled = true;
        };
    }, [wanted, currentRef, sources, turn, id]);

    const setValue = useCallback(
        (name: string, value: FormValue) => setValues((all) => ({ ...all, [name]: value })),
        [],
    );
    const reset = useCallback(() => {
        setByPage({});
        setValues({});
    }, []);

    return { fields: byPage[id] ?? [], values, setValue, reset };
}
