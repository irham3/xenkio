import React from 'react';
import { toast } from 'sonner';
import { Color } from '../types';
import { contrastRatio, formatRatio, hexToRgb, normalizeHex } from '@/features/color-picker/lib/color-utils';

interface PaletteStripProps {
    color: Color;
    onToggleLock: (id: string) => void;
    onChange: (id: string, newHex: string) => void;
}

export const PaletteStrip: React.FC<PaletteStripProps> = ({ color, onToggleLock, onChange }) => {
    // Non-null only while the HEX field is being edited.
    const [draft, setDraft] = React.useState<string | null>(null);

    const contrasts = [
        { name: 'White', ratio: contrastRatio(color.hex, '#FFFFFF') },
        { name: 'Black', ratio: contrastRatio(color.hex, '#000000') },
    ];

    const copy = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            toast.success(`${text} copied`);
        } catch {
            toast.error('Could not copy to the clipboard');
        }
    };

    const handleCopyRGB = () => {
        const { r, g, b } = hexToRgb(color.hex);
        void copy(`rgb(${r}, ${g}, ${b})`);
    };

    const handleHexChange = (value: string) => {
        const next = value.replace('#', '').toUpperCase();
        if (!/^[0-9A-F]{0,6}$/.test(next)) return;
        setDraft(next);
        if (next.length === 6) onChange(color.id, `#${next}`);
    };

    // Short (3 digit) codes apply on blur or Enter, otherwise they would cut off a 6 digit entry.
    const commitDraft = () => {
        const hex = draft === null ? null : normalizeHex(draft);
        if (hex && hex !== color.hex) onChange(color.id, hex);
        setDraft(null);
    };

    return (
        <li className="theme-fixed flex min-w-0 flex-col bg-[#fffdf6] text-[#0a1a2a] shadow-[0_8px_16px_var(--color-shade)]">
            <label className="relative block h-48 cursor-pointer" style={{ backgroundColor: color.hex }}>
                <input
                    type="color"
                    value={color.hex}
                    onChange={(e) => onChange(color.id, e.target.value.toUpperCase())}
                    aria-label={`Pick a replacement for ${color.hex}`}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
            </label>
            <div className="space-y-1 px-3 py-2">
                <div className="flex items-center font-mono text-xl font-semibold">
                    <span aria-hidden="true">#</span>
                    <input
                        type="text"
                        value={draft ?? color.hex.replace('#', '')}
                        maxLength={7}
                        onChange={(e) => handleHexChange(e.target.value)}
                        onBlur={commitDraft}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') commitDraft();
                        }}
                        aria-label={`HEX value of ${color.hex}`}
                        spellCheck={false}
                        className="min-h-11 w-full min-w-0 bg-transparent uppercase"
                    />
                </div>
                <label className="flex min-h-11 cursor-pointer items-center gap-2">
                    <input
                        type="checkbox"
                        checked={color.locked}
                        onChange={() => onToggleLock(color.id)}
                        aria-label={`Lock ${color.hex}`}
                        className="size-[1.125rem] accent-primary"
                    />
                    Locked
                </label>
                <div className="flex flex-wrap gap-x-4">
                    <button
                        type="button"
                        onClick={() => void copy(color.hex)}
                        aria-label={`Copy ${color.hex}`}
                        className="link-action"
                    >
                        HEX
                    </button>
                    <button
                        type="button"
                        onClick={handleCopyRGB}
                        aria-label={`Copy RGB of ${color.hex}`}
                        className="link-action"
                    >
                        RGB
                    </button>
                </div>
                <dl className="text-[0.9375rem]">
                    {contrasts.map(({ name, ratio }) => (
                        <div key={name} className="flex justify-between gap-2">
                            <dt>{name} text</dt>
                            <dd className="tabular-nums">
                                {formatRatio(ratio)} {ratio >= 4.5 ? 'pass' : 'fail'}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        </li>
    );
};
