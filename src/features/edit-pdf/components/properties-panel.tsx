import { useState } from 'react';
import { Copy, Trash, TextB, TextItalic } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { OCR_LANGUAGES } from '@/features/pdf-to-word/utils/ocr';
import type { useEditPdf } from '../hooks/use-edit-pdf';
import { PEN_WIDTHS, TEXT_COLORS, type FontFamily, type TextItem } from '../types';
import { MAX_SIZE, MIN_SIZE } from '../lib/text';
import { InfoDialog } from './info-dialog';

type Editor = ReturnType<typeof useEditPdf>;

const FAMILIES: { value: FontFamily; label: string }[] = [
    { value: 'sans', label: 'Sans' },
    { value: 'serif', label: 'Serif' },
    { value: 'mono', label: 'Mono' },
];

function Swatches({ value, label, onPick }: { value: string; label: string; onPick: (color: string) => void }) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            <input
                type="color"
                aria-label={`Custom ${label} color`}
                value={value}
                onChange={(e) => onPick(e.target.value)}
                className="size-9 cursor-pointer rounded-full border-0 bg-transparent p-0"
            />
            {TEXT_COLORS.map((color) => (
                <button
                    key={color}
                    type="button"
                    aria-label={`${label} color ${color}`}
                    aria-pressed={value === color}
                    onClick={() => onPick(color)}
                    className={cn(
                        'size-9 rounded-full border-2 border-white',
                        value === color ? 'ring-2 ring-primary ring-offset-1' : 'ring-1 ring-gray-300',
                    )}
                    style={{ backgroundColor: color }}
                />
            ))}
        </div>
    );
}

function TextProps({ item, editor }: { item: TextItem; editor: Editor }) {
    return (
        <section className="space-y-3">
            <h3 className="text-sm font-medium text-gray-700">Text</h3>
            <Button type="button" variant="outline" className="w-full" onClick={() => editor.setEditingId(item.id)}>
                Edit text
            </Button>
            <div className="space-y-1.5">
                <Label htmlFor="edit-pdf-size">Size (pt)</Label>
                <Input
                    id="edit-pdf-size"
                    type="number"
                    min={MIN_SIZE}
                    max={MAX_SIZE}
                    value={Math.round(item.size * 10) / 10}
                    onChange={(e) => {
                        const size = Number(e.target.value);
                        if (size > 0) editor.updateText(item, { size });
                    }}
                />
            </div>
            <div className="flex flex-wrap items-center gap-2">
                {FAMILIES.map(({ value, label }) => (
                    <Button
                        key={value}
                        type="button"
                        size="sm"
                        variant={item.family === value ? 'default' : 'outline'}
                        aria-pressed={item.family === value}
                        onClick={() => editor.updateText(item, { family: value })}
                    >
                        {label}
                    </Button>
                ))}
                <Button
                    type="button"
                    size="icon"
                    variant={item.bold ? 'default' : 'outline'}
                    aria-label="Bold"
                    aria-pressed={item.bold}
                    onClick={() => editor.updateText(item, { bold: !item.bold })}
                >
                    <TextB className="size-4" weight="duotone" />
                </Button>
                <Button
                    type="button"
                    size="icon"
                    variant={item.italic ? 'default' : 'outline'}
                    aria-label="Italic"
                    aria-pressed={item.italic}
                    onClick={() => editor.updateText(item, { italic: !item.italic })}
                >
                    <TextItalic className="size-4" weight="duotone" />
                </Button>
            </div>
            <Swatches value={item.color} label="Text" onPick={(color) => editor.updateText(item, { color })} />
        </section>
    );
}

function FindInPictures({ editor }: { editor: Editor }) {
    const [language, setLanguage] = useState<string>(OCR_LANGUAGES[0].value);
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-gray-700">Text in pictures</h4>
                <InfoDialog title="Text in pictures and scans" label="About text in pictures">
                    <p>
                        Text that is part of a picture or a scan is not a line you can click yet. Reading the page finds
                        it, and then it can be changed like any other line.
                    </p>
                    <p>The first read of each language downloads its data. The file itself is never uploaded.</p>
                </InfoDialog>
            </div>
            <select
                aria-label="Language of the text in pictures"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                disabled={editor.isScanning}
                className="field w-full text-sm"
            >
                {OCR_LANGUAGES.map(({ value, label }) => (
                    <option key={value} value={value}>
                        {label}
                    </option>
                ))}
            </select>
            <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={editor.isScanning || !editor.runs}
                onClick={() => void editor.scanImages(language)}
            >
                {editor.isScanning
                    ? 'Reading the page...'
                    : editor.scanned
                      ? 'Read this page again'
                      : 'Find text in pictures'}
            </Button>
        </div>
    );
}

/** Shows only what applies to the current mode or selection. */
export function PropertiesPanel({ editor }: { editor: Editor }) {
    const chosen = editor.items.filter((item) => editor.selectedIds.includes(item.id));
    const only = chosen.length === 1 ? chosen[0] : undefined;

    return (
        <div data-lenis-prevent className="scrollbar-hide flex h-full flex-col gap-5 overflow-y-auto p-4">
            {editor.textMode && (
                <section className="space-y-3">
                    <h3 className="text-sm font-medium text-gray-700">Edit existing text</h3>
                    <p className="text-sm text-gray-600">Click a line on the page, then type.</p>
                    <FindInPictures editor={editor} />
                </section>
            )}

            {editor.drawMode && (
                <section className="space-y-3">
                    <h3 className="text-sm font-medium text-gray-700">Pen</h3>
                    <div className="flex flex-wrap gap-2">
                        {PEN_WIDTHS.map(({ label, value }) => (
                            <Button
                                key={label}
                                type="button"
                                size="sm"
                                variant={editor.penWidth === value ? 'default' : 'outline'}
                                aria-pressed={editor.penWidth === value}
                                onClick={() => editor.setPenWidth(value)}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                    <Swatches value={editor.penColor} label="Pen" onPick={editor.setPenColor} />
                    <p className="text-sm text-gray-600">Turn Draw off to move a stroke.</p>
                </section>
            )}

            {!editor.drawMode && only?.kind === 'text' && <TextProps item={only} editor={editor} />}

            {!editor.drawMode && only?.kind === 'shape' && (
                <section className="space-y-2">
                    <h3 className="text-sm font-medium text-gray-700">Box</h3>
                    <Swatches
                        value={only.fill}
                        label="Box"
                        onPick={(fill) => editor.updateItem(only.id, { fill }, `fill:${only.id}`)}
                    />
                    {!only.multiply && (
                        <p className="text-sm text-gray-600">
                            Hides on screen only. The text underneath stays in the file.
                        </p>
                    )}
                </section>
            )}

            {!editor.drawMode && chosen.length > 0 && (
                <section className="space-y-2">
                    <h3 className="text-sm font-medium text-gray-700">
                        {chosen.length > 1 ? `${chosen.length} selected` : 'Selected'}
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                        <Button type="button" variant="outline" onClick={editor.duplicate}>
                            <Copy className="mr-2 size-4" weight="duotone" />
                            Duplicate
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            className="hover:bg-error-50 hover:text-error-600"
                            onClick={editor.removeSelected}
                        >
                            <Trash className="mr-2 size-4" weight="duotone" />
                            Delete
                        </Button>
                    </div>
                </section>
            )}

            {!editor.textMode && !editor.drawMode && chosen.length === 0 && (
                <p className="text-sm leading-relaxed text-gray-600">
                    Select something to change it. Double-click the page to add text, or right-click for more actions.
                </p>
            )}
        </div>
    );
}
