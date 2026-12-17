'use client';

import { useId, useState, type ReactNode } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choice } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { save } from '@/lib/batch-download';
import type { OutputFormat } from '@/lib/canvas-image';

const FORMAT_OPTIONS: [OutputFormat, string][] = [
    ['image/png', 'PNG'],
    ['image/jpeg', 'JPEG'],
    ['image/webp', 'WebP'],
];

interface Props {
    /** Prefix for the form field names, unique on the page. */
    name: string;
    disabled?: boolean;
    exportImage: (format: OutputFormat, quality: number) => Promise<{ blob: Blob; name: string }>;
    onSaved: () => void;
    /** More actions shown next to Download. */
    children?: ReactNode;
}

/** Format, quality and the Download button for an edited picture. */
export function ImageSave({ name, disabled, exportImage, onSaved, children }: Props) {
    const [format, setFormat] = useState<OutputFormat>('image/png');
    const [quality, setQuality] = useState(0.9);
    const [saving, setSaving] = useState(false);
    const qualityId = useId();

    const download = async () => {
        setSaving(true);
        try {
            const file = await exportImage(format, quality);
            save(file.blob, file.name);
            onSaved();
        } catch (problem) {
            toast.error(problem instanceof Error ? problem.message : 'The file could not be saved.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <Choice
                legend="Format"
                name={`${name}-format`}
                options={FORMAT_OPTIONS}
                value={format}
                onChange={setFormat}
            />
            {format === 'image/jpeg' && <DownloadRows ids={['mozjpeg']} compact />}
            {format !== 'image/png' && (
                <div className="space-y-2">
                    <div className="flex items-baseline justify-between">
                        <span id={qualityId} className="text-sm font-medium text-ink">
                            Quality
                        </span>
                        <span className="font-mono text-xs text-gray-600">{Math.round(quality * 100)}</span>
                    </div>
                    <Slider
                        aria-labelledby={qualityId}
                        className="py-3"
                        min={0.4}
                        max={1}
                        step={0.05}
                        value={[quality]}
                        onValueChange={([value]) => setQuality(value)}
                    />
                </div>
            )}
            <div className="flex flex-wrap items-center gap-3">
                <Button className="h-12 px-8" disabled={disabled || saving} onClick={() => void download()}>
                    <DownloadSimple weight="bold" aria-hidden />
                    {saving ? 'Saving' : 'Download'}
                </Button>
                {children}
            </div>
        </>
    );
}
