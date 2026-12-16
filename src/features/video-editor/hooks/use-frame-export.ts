'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { save } from '@/lib/batch-download';
import { friendly } from '../lib/messages';
import { contactSheet, grabFrame } from '../lib/media';
import { fileTimeLabel, formatTime } from '../lib/time';
import type { Edit, SourceInfo } from '../types';

const stemOf = (name: string) => name.replace(/\.[^/.]+$/, '') || 'video';

/** Saving a single frame or a contact sheet as PNG. */
export function useFrameExport(file: File | null, info: SourceInfo | null, edit: Edit, current: number) {
    const [sheetSize, setSheetSize] = useState(9);
    const [frameBusy, setFrameBusy] = useState<'frame' | 'sheet' | null>(null);

    const saveFrame = async () => {
        if (!file || !info) return;
        setFrameBusy('frame');
        try {
            const blob = await grabFrame(file, current, { edit, info });
            save(blob, `${stemOf(info.name)}-frame-${fileTimeLabel(current)}.png`);
        } catch (err) {
            console.error(err);
            toast.error('Could not save this frame. Move the playhead a little and try again.');
        } finally {
            setFrameBusy(null);
        }
    };

    const saveSheet = async () => {
        if (!file || !info) return;
        setFrameBusy('sheet');
        const mono = getComputedStyle(document.documentElement).getPropertyValue('--font-jetbrains').trim();
        try {
            const blob = await contactSheet(
                file,
                sheetSize,
                { edit, info },
                (ctx, time, x, y, width) => {
                    ctx.fillStyle = '#4a5568';
                    ctx.font = `500 15px ${mono || 'monospace'}`;
                    ctx.textBaseline = 'middle';
                    ctx.textAlign = 'center';
                    ctx.fillText(formatTime(time, 2), x + width / 2, y + 14);
                },
                () => undefined,
            );
            save(blob, `${stemOf(info.name)}-contact-sheet.png`);
        } catch (err) {
            console.error(err);
            toast.error(
                friendly(
                    err instanceof Error ? err.message : '',
                    'Could not make the contact sheet. Try fewer frames.',
                ),
            );
        } finally {
            setFrameBusy(null);
        }
    };

    return { sheetSize, setSheetSize, frameBusy, saveFrame, saveSheet };
}
