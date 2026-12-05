import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import { boxAt, downloadPdf, embedPlacements, keepOnPage, usePdfFile } from '../../sign-pdf/placement';
import { STAMP_UNITS_PER_POINT } from '../constants';
import { stampToPng } from '../lib/stamp-renderer';
import type { PDFStamp, StampTemplate } from '../types';
import { useLeaveGuard } from '@/lib/leave-guard';

/** Today in the user's time zone as yyyy-mm-dd (toISOString would give the UTC date). */
function today() {
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function useStampPdf() {
    const { pdf, error, isLoading, load, close } = usePdfFile();
    const [stamps, setStamps] = useState<PDFStamp[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [pageIndex, setPageIndex] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    useLeaveGuard(isSaving);

    const clear = useCallback(() => {
        setStamps([]);
        setSelectedId(null);
        setEditingId(null);
        setPageIndex(0);
    }, []);

    /** Also switches to another PDF; the current one stays if the new file cannot be opened. */
    const openFile = useCallback((file: File) => load(file, clear), [load, clear]);

    const reset = useCallback(() => {
        clear();
        close();
    }, [clear, close]);

    const addStamp = useCallback(
        (template: StampTemplate) => {
            if (!pdf) return;
            const page = pdf.pages[pageIndex];
            const config = template.defaultConfig;
            const offset = stamps.filter((s) => s.pageIndex === pageIndex).length * 12;
            const id = uuidv4();
            const size = {
                width: (config.width ?? 220) / STAMP_UNITS_PER_POINT,
                height: (config.height ?? 100) / STAMP_UNITS_PER_POINT,
            };
            const stamp: PDFStamp = {
                color: '#4b5563',
                borderColor: '#d1d5db',
                backgroundColor: '#f9fafb',
                fontSize: 13,
                ...config,
                date: today(),
                checklist: config.checklist?.map((item) => ({ ...item, id: uuidv4() })),
                opacity: 1,
                id,
                type: template.type,
                pageIndex,
                ...boxAt(page, size, page.width / 2 + offset, page.height / 2 + offset),
            };
            setStamps((all) => [...all, stamp]);
            setSelectedId(id);
            setEditingId(id);
        },
        [pdf, pageIndex, stamps],
    );

    const updateStamp = useCallback((id: string, updates: Partial<PDFStamp>) => {
        setStamps((all) => all.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    }, []);

    const removeStamp = useCallback((id: string) => {
        setStamps((all) => all.filter((s) => s.id !== id));
        setSelectedId((current) => (current === id ? null : current));
        setEditingId((current) => (current === id ? null : current));
    }, []);

    /** Puts the stamp at the same relative position on every page, replacing earlier copies. */
    const copyToAllPages = useCallback(
        (id: string) => {
            const source = stamps.find((s) => s.id === id);
            if (!pdf || !source) return;
            const from = pdf.pages[source.pageIndex];
            const groupId = source.groupId ?? source.id;
            const copies = pdf.pages.flatMap((page, index) => {
                if (index === source.pageIndex) return [];
                const box = boxAt(
                    page,
                    source,
                    ((source.x + source.width / 2) / from.width) * page.width,
                    ((source.y + source.height / 2) / from.height) * page.height,
                );
                return [
                    {
                        ...source,
                        ...keepOnPage(page, { ...box, rotation: source.rotation }),
                        id: uuidv4(),
                        pageIndex: index,
                        groupId,
                    },
                ];
            });
            setStamps((all) =>
                [...all.filter((s) => s.id === id || s.groupId !== groupId), ...copies].map((s) =>
                    s.id === id ? { ...s, groupId } : s,
                ),
            );
            toast.success(`Copied to ${copies.length} other ${copies.length === 1 ? 'page' : 'pages'}`);
        },
        [pdf, stamps],
    );

    const changePage = useCallback((index: number) => {
        setPageIndex(index);
        setSelectedId(null);
        setEditingId(null);
    }, []);

    const download = useCallback(async () => {
        if (!pdf) return;
        setIsSaving(true);
        try {
            const bytes = await embedPlacements(
                pdf,
                stamps.map((s) => ({ pageIndex: s.pageIndex, box: s, image: stampToPng(s), opacity: s.opacity })),
            );
            downloadPdf(bytes, `stamped-${pdf.file.name}`);
        } catch (cause) {
            console.error(cause);
            toast.error('Failed to generate the stamped PDF.');
        } finally {
            setIsSaving(false);
        }
    }, [pdf, stamps]);

    return {
        pdf,
        error,
        isLoading,
        isSaving,
        stamps,
        selectedId,
        editingId,
        pageIndex,
        openFile,
        reset,
        addStamp,
        updateStamp,
        removeStamp,
        copyToAllPages,
        selectStamp: setSelectedId,
        setEditingStamp: setEditingId,
        changePage,
        download,
    };
}
