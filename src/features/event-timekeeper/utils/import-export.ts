import type { EventItem } from '../types';

type Column = 'title' | 'presenter' | 'duration' | 'notes';

const HEADER_ALIASES: Record<Column, string[]> = {
    title: ['title', 'session', 'agenda', 'activity', 'nama', 'acara', 'judul', 'kegiatan', 'sesi', 'name'],
    presenter: ['presenter', 'speaker', 'pembicara', 'pengisi', 'pic'],
    duration: ['duration', 'durasi', 'minutes', 'menit'],
    notes: ['notes', 'note', 'catatan', 'keterangan', 'description'],
};
const COLUMNS: Column[] = ['title', 'presenter', 'duration', 'notes'];
const MAX_MINUTES = 1440;
const DEFAULT_MINUTES = 15;
// Spreadsheets run cells that start like this as formulas.
const FORMULA_START = /^(?:[=+@\t\r]|-.)/;

/** RFC 4180 parsing: quoted fields may hold the delimiter, quotes and line breaks. */
export function parseDelimited(text: string, delimiter: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (quoted) {
            if (char !== '"') cell += char;
            else if (text[i + 1] === '"') cell += text[++i];
            else quoted = false;
        } else if (char === '"' && cell.trim() === '') {
            cell = '';
            quoted = true;
        } else if (char === delimiter) {
            row.push(cell);
            cell = '';
        } else if (char === '\n' || char === '\r') {
            if (char === '\r' && text[i + 1] === '\n') i++;
            rows.push([...row, cell]);
            row = [];
            cell = '';
        } else {
            cell += char;
        }
    }
    rows.push([...row, cell]);
    return rows;
}

/** Tab (spreadsheet paste), else whichever of comma or semicolon dominates the first line. */
function detectDelimiter(text: string): string {
    const firstLine = text.split(/[\r\n]/, 1)[0].replace(/"[^"]*"/g, '');
    if (firstLine.includes('\t')) return '\t';
    return firstLine.split(';').length > firstLine.split(',').length ? ';' : ',';
}

/** Minutes from "45", "45 min", "1h 30m", "1:30" (h:mm) or "0:45:00". Null if unreadable. */
export function parseDuration(value: string): number | null {
    const text = value.trim().toLowerCase().replace(',', '.');
    let minutes: number | null = null;
    const clock = /^(\d+):([0-5]\d)(?::[0-5]\d)?$/.exec(text);
    const hours = /^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?|jam)\s*(?:(\d+)\s*(?:m|min|mins|minutes?|menit)?)?$/.exec(
        text,
    );
    const plain = /^(\d+(?:\.\d+)?)\s*(?:m|min|mins|minutes?|menit|')?$/.exec(text);
    if (clock) minutes = Number(clock[1]) * 60 + Number(clock[2]);
    else if (hours) minutes = Number(hours[1]) * 60 + Number(hours[2] ?? 0);
    else if (plain) minutes = Number(plain[1]);
    if (minutes === null || minutes <= 0) return null;
    return Math.min(MAX_MINUTES, Math.max(1, Math.round(minutes)));
}

function headerColumn(cell: string): Column | undefined {
    const name = cell
        .toLowerCase()
        .replace(/\(.*?\)/g, '')
        .trim();
    return COLUMNS.find((column) => HEADER_ALIASES[column].includes(name));
}

/** Turns spreadsheet rows, with or without a header row, into sessions. */
export function rowsToEvents(rows: string[][]): EventItem[] {
    const filled = rows
        .map((row) => row.map((cell) => cell.trim().replace(/^'(?=[=+@-])/, '')))
        .filter((row) => row.some(Boolean));
    if (filled.length === 0) return [];

    const header = filled[0].map(headerColumn);
    const named = header.filter(Boolean).length;
    const hasHeader = named >= 2 || (named === 1 && filled[0].filter(Boolean).length === 1);

    return (hasHeader ? filled.slice(1) : filled).map((row, index) => {
        const cell = (column: Column) => {
            const at = hasHeader ? header.indexOf(column) : COLUMNS.indexOf(column);
            const fallback = column === 'title' && at < 0 ? 0 : at;
            return fallback < 0 ? '' : (row[fallback] ?? '');
        };
        let presenter = cell('presenter');
        let duration = cell('duration');
        // A headerless "title, minutes" list.
        if (!hasHeader && row.length === 2 && parseDuration(presenter) !== null) {
            duration = presenter;
            presenter = '';
        }
        return {
            id: crypto.randomUUID(),
            title: cell('title') || `Session ${index + 1}`,
            presenter: presenter || '-',
            durationMinutes: parseDuration(duration) ?? DEFAULT_MINUTES,
            notes: cell('notes'),
        };
    });
}

export function parseCSV(text: string): EventItem[] {
    const clean = text.replace(/^﻿/, '');
    return rowsToEvents(parseDelimited(clean, detectDelimiter(clean)));
}

export function eventsToCSV(events: EventItem[]): string {
    const escape = (value: string) => `"${(FORMULA_START.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;
    const header = 'Title,Presenter,Duration (minutes),Notes';
    const rows = events.map((event) =>
        [escape(event.title), escape(event.presenter), event.durationMinutes, escape(event.notes)].join(','),
    );
    return [header, ...rows].join('\r\n');
}
