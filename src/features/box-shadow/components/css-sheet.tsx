'use client';

import { useState, type ReactNode } from 'react';
import { Check, Copy } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';

/*
 * The sheet of a CSS tool: what the rule draws is large and first, the controls stand beside it and the rule itself is
 * a strip of paper taped under the drawing.
 */

interface CssSheetProps {
    preview: ReactNode;
    /** Painted behind the preview, edge to edge. */
    stageClassName?: string;
    stageStyle?: React.CSSProperties;
    code: string;
    /** Under the code strip: presets and other wide things. */
    extra?: ReactNode;
    children: ReactNode;
}

export function CssSheet({ preview, stageClassName, stageStyle, code, extra, children }: CssSheetProps) {
    return (
        <div className="-m-4 grid grid-cols-[minmax(0,1fr)] sm:-m-7 min-[54rem]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] min-[54rem]:grid-rows-[auto_1fr]">
            <div
                className={cn('relative flex min-h-72 overflow-auto p-6 min-[54rem]:min-h-104', stageClassName)}
                style={stageStyle}
            >
                {preview}
            </div>
            <div className="min-w-0 space-y-6 px-4 py-6 sm:px-7 min-[54rem]:col-start-2 min-[54rem]:row-span-2 min-[54rem]:row-start-1 min-[54rem]:pt-10">
                {children}
            </div>
            <div className="min-w-0 space-y-6 px-4 pb-6 sm:px-7 min-[54rem]:pt-6">
                <CodeStrip code={code} />
                {extra}
            </div>
        </div>
    );
}

/** The main copy button of a tool whose result is text. */
export function CopyAction({ text, label = 'Copy', what }: { text: string; label?: string; what: string }) {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            toast.success(`${what} copied`);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error(`Could not copy the ${what}`);
        }
    };

    return (
        <button type="button" onClick={copy} disabled={!text} className="btn-primary">
            {copied ? <Check className="size-4" weight="bold" /> : <Copy className="size-4" weight="bold" />}
            {copied ? 'Copied' : label}
        </button>
    );
}

export function CodeStrip({ code, label = 'CSS' }: { code: string; label?: string }) {
    return (
        <div className="theme-fixed relative bg-[#fffdf6] px-5 pt-3 pb-5 text-[#0a1a2a] shadow-[0_8px_18px_var(--color-shade)]">
            <span aria-hidden="true" className="absolute -top-2.5 left-6 h-5 w-16 -rotate-3 bg-[#ffe08a]/80" />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">{label} code</h2>
                <CopyAction text={code} label={`Copy ${label}`} what={label} />
            </div>
            <pre className="mt-3 max-h-96 overflow-auto font-mono text-[0.9375rem] leading-6 break-words whitespace-pre-wrap">
                {code}
            </pre>
        </div>
    );
}

interface SliderRowProps {
    label: string;
    /** The value with its unit, shown beside the label. */
    shown: ReactNode;
    value: number;
    min: number;
    max: number;
    step?: number;
    onChange: (value: number) => void;
    'aria-label'?: string;
}

export function SliderRow({ label, shown, value, min, max, step, onChange, ...props }: SliderRowProps) {
    return (
        <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
                <span className="text-ink">{label}</span>
                <span className="font-medium text-ink tabular-nums">{shown}</span>
            </div>
            <Slider
                min={min}
                max={max}
                step={step}
                value={[value]}
                onValueChange={([next]) => onChange(next)}
                aria-label={props['aria-label'] ?? label}
            />
        </div>
    );
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="space-y-3">
            <h2 className="text-lg font-semibold text-ink">{title}</h2>
            {children}
        </section>
    );
}

/** A row of underlined names: each one loads a ready setting. */
export function PresetRow({ names, onPick }: { names: readonly string[]; onPick: (index: number) => void }) {
    return (
        <div className="flex flex-wrap gap-x-5">
            {names.map((name, index) => (
                <button key={name} type="button" onClick={() => onPick(index)} className="link-action">
                    {name}
                </button>
            ))}
        </div>
    );
}

interface SwatchesProps {
    colors: readonly string[];
    value: string;
    onPick: (color: string) => void;
    label: (color: string) => string;
}

export function Swatches({ colors, value, onPick, label }: SwatchesProps) {
    return (
        <div className="flex flex-wrap gap-1">
            {colors.map((color) => (
                <button
                    key={color}
                    type="button"
                    onClick={() => onPick(color)}
                    aria-label={label(color)}
                    aria-pressed={value === color}
                    className="flex size-11 cursor-pointer items-center justify-center"
                >
                    <span
                        className={cn(
                            'size-8 rounded-full border border-gray-300',
                            value === color && 'outline-2 outline-offset-2 outline-(--color-ink)',
                        )}
                        style={{ background: color }}
                    />
                </button>
            ))}
        </div>
    );
}

interface ColorTextProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    id?: string;
}

/** A color swatch and the text behind it, passed on exactly as typed. */
export function ColorText({ label, value, onChange, id }: ColorTextProps) {
    return (
        <div className="min-w-0 space-y-1">
            <span className="block text-ink">{label}</span>
            <div className="flex items-center gap-2">
                <input
                    id={id}
                    type="color"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    aria-label={label}
                    className="size-11 shrink-0 cursor-pointer border border-gray-300 bg-surface p-1"
                />
                <input
                    type="text"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    aria-label={`${label} hex`}
                    spellCheck={false}
                    className="field min-w-0 font-mono"
                />
            </div>
        </div>
    );
}

export function CheckRow({
    label,
    checked,
    onChange,
}: {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) {
    return (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-ink">
            <input
                type="checkbox"
                checked={checked}
                onChange={(event) => onChange(event.target.checked)}
                className="size-[1.125rem] shrink-0 accent-primary"
            />
            {label}
        </label>
    );
}
