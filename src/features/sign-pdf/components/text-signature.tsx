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
    await document.fonts.load(font, text);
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
                <span className="text-sm font-medium text-gray-700">Type your name</span>
                <input
                    type="text"
                    value={text}
                    maxLength={MAX_LENGTH}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Signature text..."
                    className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-all"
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
                            "p-4 border rounded-xl text-xl text-center break-words transition-all bg-gray-50 hover:bg-white hover:shadow-md",
                            selectedFont === font.family ? "border-primary-500 bg-white shadow-sm ring-1 ring-primary-500" : "border-gray-200"
                        )}
                        style={{ fontFamily: font.family, color: color }}
                    >
                        {text || font.name}
                    </button>
                ))}
            </div>

            <Button
                type="submit"
                disabled={!text.trim()}
                className="w-full bg-primary-600 hover:bg-primary-700 h-11 text-base font-semibold transition-all shadow-lg shadow-primary-600/20"
            >
                <Check className="w-4 h-4 mr-2"  weight="duotone"/>
                Use Text Signature
            </Button>
        </form>
    );
}
