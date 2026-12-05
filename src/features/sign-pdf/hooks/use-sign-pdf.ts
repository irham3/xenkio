import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import { boxAt, downloadPdf, embedPlacements, usePdfFile } from '../placement';
import { DEFAULT_SIGNATURE_BOUNDS } from '../constants';
import type { SignatureImage } from '../lib/signature-image';
import type { PDFSignature, SignMode } from '../types';
import { useLeaveGuard } from '@/lib/leave-guard';

export function useSignPdf() {
    const { pdf, error, isLoading, load, close } = usePdfFile();
    const [signatures, setSignatures] = useState<PDFSignature[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [pageIndex, setPageIndex] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    useLeaveGuard(isSaving);

    const clear = useCallback(() => {
        setSignatures([]);
        setSelectedId(null);
        setEditingId(null);
        setPageIndex(0);
    }, []);

    const openFile = useCallback((file: File) => load(file, clear), [load, clear]);

    const reset = useCallback(() => {
        clear();
        close();
    }, [clear, close]);

    const updateSignature = useCallback((id: string, updates: Partial<PDFSignature>) => {
        setSignatures((all) => all.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    }, []);

    const removeSignature = useCallback((id: string) => {
        setSignatures((all) => all.filter((s) => s.id !== id));
        setSelectedId((current) => (current === id ? null : current));
        setEditingId((current) => (current === id ? null : current));
    }, []);

    /** Replaces the signature being edited, or places a new one in the middle of the current page. */
    const applySignature = useCallback(
        (image: SignatureImage, type: SignMode) => {
            if (!pdf) return;
            const aspect = image.imageWidth / image.imageHeight;
            const edited = signatures.find((s) => s.id === editingId);

            if (edited) {
                // Same area and centre as before, with the new image's proportions.
                const width = Math.sqrt(edited.width * edited.height * aspect);
                const box = boxAt(
                    pdf.pages[edited.pageIndex],
                    { width, height: width / aspect },
                    edited.x + edited.width / 2,
                    edited.y + edited.height / 2,
                );
                updateSignature(edited.id, { ...image, ...box, type });
                setEditingId(null);
                return;
            }

            const page = pdf.pages[pageIndex];
            const scale = Math.min(DEFAULT_SIGNATURE_BOUNDS.width / aspect, DEFAULT_SIGNATURE_BOUNDS.height);
            const offset = signatures.filter((s) => s.pageIndex === pageIndex).length * 16;
            const id = uuidv4();
            setSignatures((all) => [
                ...all,
                {
                    id,
                    type,
                    pageIndex,
                    ...image,
                    ...boxAt(
                        page,
                        { width: scale * aspect, height: scale },
                        page.width / 2 + offset,
                        page.height / 2 + offset,
                    ),
                },
            ]);
            setSelectedId(id);
        },
        [pdf, signatures, editingId, pageIndex, updateSignature],
    );

    const download = useCallback(async () => {
        if (!pdf) return;
        setIsSaving(true);
        try {
            const bytes = await embedPlacements(
                pdf,
                signatures.map((s) => ({ pageIndex: s.pageIndex, box: s, image: s.dataUrl })),
            );
            downloadPdf(bytes, `signed_${pdf.file.name}`);
        } catch (cause) {
            console.error(cause);
            toast.error('Failed to sign the PDF.');
        } finally {
            setIsSaving(false);
        }
    }, [pdf, signatures]);

    return {
        pdf,
        error,
        isLoading,
        isSaving,
        signatures,
        selectedId,
        editingId,
        pageIndex,
        openFile,
        reset,
        applySignature,
        updateSignature,
        removeSignature,
        selectSignature: setSelectedId,
        setEditingId,
        setPageIndex,
        download,
    };
}
