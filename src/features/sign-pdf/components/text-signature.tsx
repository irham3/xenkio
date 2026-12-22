import React, { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Check } from '@phosphor-icons/react/dist/ssr';
import { fontDancing, fontGreatVibes, fontAlexBrush, fontPacifico, fontSatisfy } from '../fonts';
import { createCanvas, cropToInk, type SignatureImage } from '../lib/signature-image';

// Canvas cannot read CSS variables, so both the buttons and the canvas use the real family names.
const FONTS = [
    { name: 'Dancing Script', family: fontDancing.style.fontFamily },
    { name: 'Great Vibes', family: fontGreatVibes.style.fontFamily },
    { name: 'Alex Brush', family: fontAlexBrush.style.fontFamily },
    { name: 'Pacifico', family: fontPacifico.style.fontFamily },
    { name: 'Satisfy', family: fontSatisfy.style.fontFamily },
];

const FONT_SIZE = 120;
const MAX_LENGTH = 60;

interface TextSignatureProps {
    onSave: (image: SignatureImage) => void;
    color: string;
}

async function renderText(text: string, family: string, color: string) {
    const font = `${FONT_SIZE}px ${family}`;
    // Load the signature face alone: next/font adds a local Arial fallback, and where Arial is missing
    // (most Linux) loading the whole list rejects.
    const [face] = family.split(',');
    await document.fonts.load(`${FONT_SIZE}px ${face}`, text);
    const measure = createCanvas(1, 1).context;
    measure.font = font;
    // Generous margins for swashes that overhang the measured width; cropToInk removes the rest.
    const { canvas, context } = createCanvas(Math.ceil(measure.measureText(text).width) + FONT_SIZE * 2, FONT_SIZE * 3);
    context.font = font;
    context.fillStyle = color;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, canvas.width / 2, canvas.height / 2);
    return cropToInk(canvas);
}

export function TextSignature({ onSave, color }: TextSignatureProps) {
    const [text, setText] = useState('');
    const [selectedFont, setSelectedFont] = useState(FONTS[0].family);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!text.trim()) return;
        try {
            const image = await renderText(text.trim(), selectedFont, color);
            if (image) onSave(image);
            else toast.error('This text has no visible characters.');
        } catch (cause) {
            console.error(cause);
            toast.error('Could not create the text signature.');
        }
    };

    return (
        <form className="space-y-6" onSubmit={handleSave}>
            <label className="block space-y-2">
                <span className="font-medium text-ink">Type your name</span>
                <input
                    type="text"
                    value={text}
                    maxLength={MAX_LENGTH}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Signature text..."
                    className="field w-full"
                />
            </label>

            <div className="grid grid-cols-2 gap-3">
                {FONTS.map((font) => (
                    <button
                        key={font.name}
                        type="button"
                        onClick={() => setSelectedFont(font.family)}
                        aria-pressed={selectedFont === font.family}
                        aria-label={`${font.name} style`}
                        className={cn(
                            'min-h-14 break-words rounded-xl border bg-surface p-4 text-center text-xl transition-colors hover:bg-washi-deep',
                            selectedFont === font.family ? 'border-primary ring-1 ring-primary' : 'border-gray-200',
                        )}
                        style={{ fontFamily: font.family, color: color }}
                    >
                        {text || font.name}
                    </button>
                ))}
            </div>

            <Button type="submit" variant="outline" disabled={!text.trim()} className="h-11 w-full text-base">
                <Check className="w-4 h-4 mr-2" weight="bold" />
                Use text signature
            </Button>
        </form>
    );
}
