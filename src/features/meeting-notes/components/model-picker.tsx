'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { createEngine } from '../lib/engine';
import { isSaved, type ModelOption } from '../lib/models';

const sizeLabel = (mb: number) => (mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : `${mb} MB`);

/** Whether a model is already on this device, and a way to fetch it ahead of time. */
export function ModelDownload({ option, disabled }: { option: ModelOption; disabled?: boolean }) {
    const [saved, setSaved] = useState(false);
    const [percent, setPercent] = useState<number | null>(null);
    const mounted = useRef(true);

    useEffect(() => {
        let current = true;
        mounted.current = true;
        void isSaved(option).then((value) => current && setSaved(value));
        return () => {
            current = false;
            mounted.current = false;
        };
    }, [option]);

    const download = async () => {
        setPercent(0);
        try {
            const engine = await createEngine(option.spec, (value) => mounted.current && setPercent(value));
            engine.dispose();
            if (mounted.current) setSaved(true);
        } catch (error) {
            toast.error(`Could not download the ${option.label.toLowerCase()} model`, {
                description: error instanceof Error ? error.message : undefined,
            });
        }
        if (mounted.current) setPercent(null);
    };

    if (percent !== null) {
        return (
            <div className="flex items-center gap-3" role="status">
                <Progress value={percent} className="h-2" aria-label={`Downloading ${option.label}`} />
                <span className="text-sm tabular-nums text-gray-600">{percent}%</span>
            </div>
        );
    }
    if (saved) {
        return (
            <p className="flex items-center gap-1.5 text-sm text-success-700">
                <CheckCircle className="size-4" weight="bold" aria-hidden="true" />
                Saved on this device
            </p>
        );
    }
    return (
        <Button variant="outline" size="sm" onClick={download} disabled={disabled || !option.supported}>
            <DownloadSimple className="mr-2 size-4" weight="bold" />
            Download {sizeLabel(option.size)}
        </Button>
    );
}

interface ModelPickerProps {
    legend: string;
    hint: string;
    name: string;
    options: ModelOption[];
    value: string;
    onChange: (id: string) => void;
    /** One more choice that is not a downloaded model, such as "off". */
    extra?: { value: string; label: string };
    disabled?: boolean;
}

export function ModelPicker({ legend, hint, name, options, value, onChange, extra, disabled }: ModelPickerProps) {
    const selected = options.find((option) => option.id === value);
    const row =
        'flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-gray-300 bg-surface p-3 text-sm has-[:checked]:border-ink has-[:disabled]:cursor-default has-[:disabled]:opacity-60';
    return (
        <fieldset className="space-y-2" disabled={disabled}>
            <legend className="text-sm font-semibold text-ink">{legend}</legend>
            <p className="text-sm text-gray-600">{hint}</p>
            {options.map((option) => (
                <label key={option.id} className={row}>
                    <input
                        type="radio"
                        name={name}
                        className="mt-0.5"
                        checked={value === option.id}
                        disabled={!option.supported}
                        onChange={() => onChange(option.id)}
                    />
                    <span>
                        <span className="block font-medium text-ink">
                            {option.label} <span className="font-normal text-gray-600">{sizeLabel(option.size)}</span>
                        </span>
                        <span className="block text-gray-600">
                            {option.supported ? option.detail : 'Needs WebGPU, which this browser does not offer.'}
                        </span>
                    </span>
                </label>
            ))}
            {extra && (
                <label className={row}>
                    <input
                        type="radio"
                        name={name}
                        className="mt-0.5"
                        checked={value === extra.value}
                        onChange={() => onChange(extra.value)}
                    />
                    <span className="font-medium text-ink">{extra.label}</span>
                </label>
            )}
            {selected?.supported && <ModelDownload key={selected.probe} option={selected} disabled={disabled} />}
        </fieldset>
    );
}
