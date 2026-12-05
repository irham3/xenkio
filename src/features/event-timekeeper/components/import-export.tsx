'use client';

import { EventItem } from '../types';
import { UploadSimple, DownloadSimple, FileXls } from '@phosphor-icons/react/dist/ssr';
import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { isRecord } from '@/features/timer/lib/parse';
import { PasteImportModal } from './paste-import-modal';
import { parseCSV, rowsToEvents, eventsToCSV } from '../utils/import-export';

interface ImportExportProps {
    items: EventItem[];
    onImport: (events: EventItem[]) => void;
}

// A schedule is tiny; the cap also limits what the spreadsheet parser has to chew on.
const MAX_FILE_BYTES = 5 * 1024 * 1024;

async function readSpreadsheet(file: File): Promise<EventItem[]> {
    // Loaded on demand to keep the page bundle small.
    const XLSX = await import('xlsx');
    const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: '' });
    return rowsToEvents(rows.map((row) => row.map(String)));
}

function readJson(text: string): EventItem[] {
    const data: unknown = JSON.parse(text);
    if (!Array.isArray(data)) return [];
    const header = ['title', 'presenter', 'duration', 'notes'];
    const rows = data
        .filter(isRecord)
        .map((item) =>
            [item.title, item.presenter, item.durationMinutes ?? item.duration, item.notes].map((value) =>
                String(value ?? ''),
            ),
        );
    return rows.length > 0 ? rowsToEvents([header, ...rows]) : [];
}

async function readSchedule(file: File): Promise<EventItem[]> {
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (extension === 'xlsx' || extension === 'xls') return readSpreadsheet(file);
    const text = await file.text();
    return extension === 'json' ? readJson(text) : parseCSV(text);
}

export function ImportExport({ items, onImport }: ImportExportProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);

    const handleFileChange = useCallback(
        async (e: React.ChangeEvent<HTMLInputElement>) => {
            const input = e.target;
            const file = input.files?.[0];
            if (!file) return;
            // Cleared first so the same file can be picked again.
            input.value = '';

            if (file.size > MAX_FILE_BYTES) {
                toast.error('That file is larger than 5 MB.');
                return;
            }
            try {
                const events = await readSchedule(file);
                if (events.length > 0) onImport(events);
                else toast.error('No sessions found in that file.');
            } catch {
                toast.error('Could not read that file. Try saving it as CSV.');
            }
        },
        [onImport],
    );

    const handleExport = useCallback(() => {
        const csv = eventsToCSV(items);
        // The BOM makes Excel read the file as UTF-8.
        const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'event-schedule.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 0);
    }, [items]);

    return (
        <div className="flex flex-wrap items-center gap-2">
            <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,.xlsx,.xls,.json"
                onChange={handleFileChange}
                className="hidden"
            />
            <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 bg-surface border border-gray-200 rounded-lg hover:border-primary-300 hover:text-primary-600 transition-colors"
            >
                <UploadSimple className="w-3.5 h-3.5" weight="duotone" />
                Import file
            </button>
            <button
                onClick={() => setIsPasteModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 bg-surface border border-gray-200 rounded-lg hover:border-primary-300 hover:text-primary-600 transition-colors"
            >
                <UploadSimple className="w-3.5 h-3.5" weight="duotone" />
                Paste
            </button>
            <button
                onClick={handleExport}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 bg-surface border border-gray-200 rounded-lg hover:border-primary-300 hover:text-primary-600 transition-colors"
                title="Export as CSV"
            >
                <DownloadSimple className="w-3.5 h-3.5" weight="duotone" />
                Export
            </button>
            <div className="flex items-center gap-1 text-xs text-gray-600">
                <FileXls className="w-3 h-3" weight="duotone" />
                CSV, Excel, JSON
            </div>

            <PasteImportModal
                isOpen={isPasteModalOpen}
                onClose={() => setIsPasteModalOpen(false)}
                onImport={(events: EventItem[]) => {
                    onImport(events);
                    setIsPasteModalOpen(false);
                }}
            />
        </div>
    );
}
