'use client';

import { DownloadRows } from '@/components/tools/download-rows';
import { ocrDownloadId } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { Plus, Trash } from '@phosphor-icons/react/dist/ssr';
import { Choice } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { KIND_NAMES, REDACT_STYLES } from '../constants';
import type { Scan } from '../hooks/use-screenshots';
import type { Box, RedactStyle } from '../types';

interface RedactPanelProps {
    boxes: Box[];
    scan: Scan;
    style: RedactStyle;
    drawing: boolean;
    onStyle: (style: RedactStyle) => void;
    onDrawing: (drawing: boolean) => void;
    onAdd: () => void;
    onChange: (id: string, change: Partial<Box>) => void;
    onRemove: (id: string) => void;
    onCancel: () => void;
    onRescan: () => void;
    active: string | null;
    onActive: (id: string) => void;
}

function status(scan: Scan, found: number) {
    if (scan.status === 'queued') return 'Waiting for the other screenshots to be read…';
    if (scan.status === 'running') return 'Reading the text on your device…';
    if (scan.status === 'failed') return 'The text reader did not start. Scan again, or download it again.';
    if (scan.status === 'missing')
        return 'Not checked: the English text reader is not downloaded. You can draw boxes yourself.';
    if (scan.status === 'stopped') return 'Scan stopped. Scan again, or draw boxes yourself.';
    if (found === 0)
        return 'No emails, phone numbers, IP addresses or keys found. Check the picture yourself: text recognition can miss things.';
    return `Found ${found} ${found === 1 ? 'thing' : 'things'} to check. Text recognition can miss things, so look over the picture too.`;
}

export function RedactPanel(props: RedactPanelProps) {
    const { boxes, scan, style, drawing } = props;
    const saved = useDownloaded(ocrDownloadId('eng'));
    const found = boxes.filter((box) => box.found).length;
    const percent = scan.status === 'running' ? Math.round(scan.progress * 100) : 0;

    return (
        <div className="space-y-4">
            <div className="space-y-2" role="status" aria-live="polite">
                <p className="text-sm text-gray-600">{status(scan, found)}</p>
                {(scan.status === 'running' || scan.status === 'queued') && (
                    <>
                        <Progress value={percent} className="h-2" aria-label="Reading text" aria-valuenow={percent} />
                        <Button variant="outline" size="sm" className="h-11" onClick={props.onCancel}>
                            Cancel scan
                        </Button>
                    </>
                )}
                {scan.status === 'missing' && <DownloadRows ids={[ocrDownloadId('eng')]} compact />}
                {(scan.status === 'failed' || scan.status === 'stopped' || (scan.status === 'missing' && saved)) && (
                    <Button variant="outline" size="sm" className="h-11" onClick={props.onRescan}>
                        {scan.status === 'missing' ? 'Scan the picture' : 'Scan again'}
                    </Button>
                )}
            </div>

            {boxes.length > 0 && (
                <ul className="max-h-72 overflow-y-auto">
                    {boxes.map((box) => {
                        const name = box.found ? KIND_NAMES[box.found.kind] : 'Box you drew';
                        return (
                            <li
                                key={box.id}
                                onPointerEnter={() => props.onActive(box.id)}
                                onFocus={() => props.onActive(box.id)}
                                className={cn(
                                    'flex min-h-12 items-center gap-3 border-b border-dashed border-gray-200 py-1 last:border-b-0',
                                    props.active === box.id && 'bg-primary-50',
                                )}
                            >
                                <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-between gap-3">
                                    <span className="min-w-0">
                                        <span className="block text-sm font-medium text-ink">{name}</span>
                                        {box.found && (
                                            <span
                                                className="block truncate font-mono text-xs text-gray-600"
                                                title={box.found.text}
                                            >
                                                {box.found.text}
                                            </span>
                                        )}
                                    </span>
                                    <Switch
                                        checked={box.on}
                                        onCheckedChange={(on) => props.onChange(box.id, { on })}
                                        aria-label={`Hide ${name} ${box.found?.text ?? ''}`}
                                    />
                                </label>
                                {!box.found && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Remove box"
                                        onClick={() => props.onRemove(box.id)}
                                    >
                                        <Trash className="size-4" weight="bold" aria-hidden />
                                    </Button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}

            <Button
                variant="outline"
                size="sm"
                className="h-11 aria-pressed:bg-washi-deep"
                aria-pressed={drawing}
                onClick={() => props.onDrawing(!drawing)}
            >
                {drawing ? 'Stop drawing' : 'Draw a box'}
            </Button>
            {drawing && <p className="text-xs text-gray-600">Drag on the picture over what should be hidden.</p>}

            <details className="border-t border-dashed border-gray-200 pt-2">
                <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-ink focus-visible:ring-2 focus-visible:ring-primary">
                    More options
                </summary>
                <div className="space-y-4 pt-2">
                    <Choice
                        legend="Hide with"
                        name="redact-style"
                        options={REDACT_STYLES}
                        value={style}
                        onChange={props.onStyle}
                    />
                    <p className="text-xs text-gray-600">
                        Both overwrite the pixels. The blur is painted from the colours around the box, so the file
                        holds nothing of the text to recover.
                    </p>
                    <Button variant="ghost" size="sm" className="h-11" onClick={props.onAdd}>
                        <Plus className="mr-1.5 size-4" weight="bold" aria-hidden />
                        Add a box with the keyboard
                    </Button>
                    <p className="text-xs text-gray-600">
                        Drag a box to move it and its corner to resize it. From the keyboard: arrow keys move, Shift
                        resizes, Delete removes.
                    </p>
                </div>
            </details>
        </div>
    );
}
