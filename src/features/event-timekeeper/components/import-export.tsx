'use client';

import { EventItem } from '../types';
import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { isRecord } from '@/features/timer/lib/parse';
import { PasteImportModal } from './paste-import-modal';
import { parseCSV, rowsToEvents, eventsToCSV } from '../utils/import-export';

interface ImportExportProps {
    items: EventItem[];
    onImport: (events: EventItem[]) => void;
}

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
        <div className="flex flex-wrap items-center gap-x-5">
            <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,.xlsx,.xls,.json"
                onChange={handleFileChange}
                className="hidden"
            />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="link-action">
                Import file
            </button>
            <button type="button" onClick={() => setIsPasteModalOpen(true)} className="link-action">
                Paste
            </button>
            <button type="button" onClick={handleExport} className="link-action" title="Export as CSV">
                Export
            </button>
            <span className="text-gray-600">CSV, Excel, JSON</span>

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
