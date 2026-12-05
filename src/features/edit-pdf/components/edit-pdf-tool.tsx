import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { useDropzone } from 'react-dropzone';
import {
    ArrowClockwise,
    ArrowDown,
    ArrowUp,
    PencilSimpleLine,
    DownloadSimple,
    Image as ImageIcon,
    Plus,
    Trash,
    UploadSimple,
    TextT,
    Square,
    HighlighterCircle,
    WarningCircle,
    CursorText,
    TextB,
    TextItalic,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useEditPdf } from '../hooks/use-edit-pdf';
import { PdfViewer } from './pdf-viewer';
import { PEN_WIDTHS, SHAPE_PRESETS, TEXT_COLORS, type FontFamily, type ShapePreset } from '../types';
import { MAX_SIZE, MIN_SIZE } from '../lib/text';
import { OCR_LANGUAGES } from '@/features/pdf-to-word/utils/ocr';

const FAMILIES: { value: FontFamily; label: string }[] = [
    { value: 'sans', label: 'Sans' },
    { value: 'serif', label: 'Serif' },
    { value: 'mono', label: 'Mono' },
];

const SHAPE_ICONS: Record<ShapePreset, typeof Square> = {
    highlight: HighlighterCircle,
    cover: Square,
    black: Square,
};

export function EditPdfTool() {
    const editor = useEditPdf();
    const { pdf, items, selectedId, pageOrder, pageIndex } = editor;
    const imageInput = useRef<HTMLInputElement>(null);
    const [language, setLanguage] = useState(OCR_LANGUAGES[0].value);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (files: File[]) => {
            if (files[0]) editor.openFile(files[0]);
        },
        onDropRejected: () => toast.error('Choose a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
    });

    if (!pdf) {
        return (
            <div className="mx-auto w-full max-w-4xl">
                <div
                    {...getRootProps()}
                    className={cn('dropzone cursor-pointer px-6 py-12', isDragActive && 'border-primary bg-primary-50')}
                >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center justify-center gap-4 text-center">
                        <UploadSimple className="size-10 text-primary" weight="duotone" />
                        <div className="space-y-2">
                            <p className="text-lg font-semibold text-ink">
                                {isDragActive ? 'Drop your PDF here' : 'Select PDF file'}
                            </p>
                            <p className="text-gray-600">or drag and drop it here, up to 20MB</p>
                        </div>
                        <Button size="lg" type="button" disabled={editor.isLoading}>
                            <Plus className="mr-2 h-4 w-4" weight="duotone" />
                            {editor.isLoading ? 'Loading PDF...' : 'Select PDF file'}
                        </Button>
                        {editor.error && (
                            <p role="alert" className="text-sm text-error-600">
                                {editor.error}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    const selected = items.find((item) => item.id === selectedId);

    return (
        <div className="flex h-auto flex-col gap-4 lg:h-[calc(100vh-8rem)] lg:min-h-[750px] lg:flex-row">
            <div className="flex h-[600px] min-w-0 flex-col gap-4 lg:h-full lg:w-2/3">
                <PdfViewer
                    pdf={pdf}
                    pageIndex={pageIndex}
                    page={editor.pages[pageIndex]}
                    rotation={editor.rotations[pageIndex] ?? 0}
                    order={pageOrder}
                    items={items}
                    selectedId={selectedId}
                    runs={editor.runs}
                    textMode={editor.textMode}
                    pen={
                        editor.drawMode
                            ? { color: editor.penColor, width: editor.penWidth, onStroke: editor.addInk }
                            : undefined
                    }
                    onEditRun={editor.editRun}
                    onPageChange={editor.setPageIndex}
                    onUpdate={editor.updateItem}
                    onUpdateText={editor.updateText}
                    onRemove={editor.removeItem}
                    onSelect={editor.selectItem}
                />
            </div>

            <div className="panel scrollbar-hide flex h-full flex-col gap-6 overflow-y-auto p-5 lg:w-1/3">
                <div className="flex items-center justify-between border-b pb-2">
                    <h2 className="text-lg font-semibold text-ink">Edit PDF</h2>
                    <Button
                        variant="ghost"
                        onClick={editor.reset}
                        className="text-error-600 hover:bg-error-50 hover:text-error-600"
                    >
                        Reset
                    </Button>
                </div>

                <section className="space-y-2">
                    <Button
                        type="button"
                        variant={editor.textMode ? 'default' : 'outline'}
                        className="w-full"
                        aria-pressed={editor.textMode}
                        onClick={() => {
                            editor.setTextMode(!editor.textMode);
                            editor.setDrawMode(false);
                        }}
                    >
                        <CursorText className="mr-2 h-4 w-4" weight="duotone" />
                        {editor.textMode ? 'Click a line to edit it' : 'Edit existing text'}
                    </Button>
                    {editor.textMode && (
                        <p className="text-xs leading-relaxed text-gray-600">
                            The changed line is drawn over the old one, so the old text stays in the file and can still
                            be found by search. Font and colour are matched by eye, and lines that are rotated cannot be
                            edited.
                        </p>
                    )}
                    {editor.textMode && (
                        <div className="space-y-2 rounded-xl border border-gray-200 p-3">
                            <p className="text-xs leading-relaxed text-gray-600">
                                Text that is part of a picture or a scan is not a line yet. Read this page to find it.
                                The first read of a language downloads its data.
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                                <select
                                    aria-label="Language of the text in pictures"
                                    value={language}
                                    onChange={(e) => setLanguage(e.target.value)}
                                    disabled={editor.isScanning}
                                    className="field w-auto text-sm"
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
                        </div>
                    )}
                </section>

                <section className="space-y-3">
                    <Button
                        type="button"
                        variant={editor.drawMode ? 'default' : 'outline'}
                        className="w-full"
                        aria-pressed={editor.drawMode}
                        onClick={() => {
                            editor.setDrawMode(!editor.drawMode);
                            editor.setTextMode(false);
                        }}
                    >
                        <PencilSimpleLine className="mr-2 h-4 w-4" weight="duotone" />
                        {editor.drawMode ? 'Drag on the page to draw' : 'Draw'}
                    </Button>
                    {editor.drawMode && (
                        <div className="space-y-2">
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
                            <div className="flex flex-wrap items-center gap-2">
                                <input
                                    type="color"
                                    aria-label="Custom pen color"
                                    value={editor.penColor}
                                    onChange={(e) => editor.setPenColor(e.target.value)}
                                    className="size-11 cursor-pointer rounded-full border-0 bg-transparent p-0"
                                />
                                {TEXT_COLORS.map((value) => (
                                    <button
                                        key={value}
                                        type="button"
                                        aria-label={`Pen color ${value}`}
                                        aria-pressed={editor.penColor === value}
                                        onClick={() => editor.setPenColor(value)}
                                        className={cn(
                                            'size-11 rounded-full border-2 border-white transition-shadow',
                                            editor.penColor === value
                                                ? 'ring-2 ring-primary ring-offset-1'
                                                : 'ring-1 ring-gray-300',
                                        )}
                                        style={{ backgroundColor: value }}
                                    />
                                ))}
                            </div>
                            <p className="text-xs leading-relaxed text-gray-600">
                                Each stroke becomes its own item. Turn Draw off to move, resize or delete it.
                            </p>
                        </div>
                    )}
                </section>

                <section className="space-y-3">
                    <h3 className="text-sm font-medium text-gray-700">
                        Add to page {pageOrder.indexOf(pageIndex) + 1}
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                        <Button type="button" variant="outline" onClick={editor.addText}>
                            <TextT className="mr-2 h-4 w-4" weight="duotone" />
                            Text
                        </Button>
                        <Button type="button" variant="outline" onClick={() => imageInput.current?.click()}>
                            <ImageIcon className="mr-2 h-4 w-4" weight="duotone" />
                            Image
                        </Button>
                        {(Object.keys(SHAPE_PRESETS) as ShapePreset[]).map((preset) => {
                            const Icon = SHAPE_ICONS[preset];
                            return (
                                <Button
                                    key={preset}
                                    type="button"
                                    variant="outline"
                                    onClick={() => editor.addShape(preset)}
                                >
                                    <Icon className="mr-2 h-4 w-4" weight="duotone" />
                                    {SHAPE_PRESETS[preset].label}
                                </Button>
                            );
                        })}
                    </div>
                    <input
                        ref={imageInput}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        tabIndex={-1}
                        aria-label="Choose an image to add"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void editor.addImage(file);
                            e.target.value = '';
                        }}
                    />
                    <p className="flex gap-2 text-xs leading-relaxed text-gray-600">
                        <WarningCircle className="mt-0.5 size-4 shrink-0" weight="duotone" aria-hidden="true" />
                        <span>
                            A white or black box hides text on screen, but the original text is still inside the file
                            and can be copied. It does not remove anything.
                        </span>
                    </p>
                </section>

                {selected?.kind === 'text' && (
                    <section className="space-y-3 border-t pt-4">
                        <h3 className="text-sm font-medium text-gray-700">Text</h3>
                        <Textarea
                            aria-label="Text"
                            rows={3}
                            value={selected.text}
                            onChange={(e) => editor.updateText(selected, { text: e.target.value })}
                        />
                        <div className="space-y-1.5">
                            <Label htmlFor="edit-pdf-size">Size (pt)</Label>
                            <Input
                                id="edit-pdf-size"
                                type="number"
                                min={MIN_SIZE}
                                max={MAX_SIZE}
                                value={Math.round(selected.size * 10) / 10}
                                onChange={(e) => {
                                    const size = Number(e.target.value);
                                    if (size > 0) editor.updateText(selected, { size });
                                }}
                            />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {FAMILIES.map(({ value, label }) => (
                                <Button
                                    key={value}
                                    type="button"
                                    size="sm"
                                    variant={selected.family === value ? 'default' : 'outline'}
                                    aria-pressed={selected.family === value}
                                    onClick={() => editor.updateText(selected, { family: value })}
                                >
                                    {label}
                                </Button>
                            ))}
                            <Button
                                type="button"
                                size="icon"
                                variant={selected.bold ? 'default' : 'outline'}
                                aria-label="Bold"
                                aria-pressed={selected.bold}
                                onClick={() => editor.updateText(selected, { bold: !selected.bold })}
                            >
                                <TextB className="h-4 w-4" weight="duotone" />
                            </Button>
                            <Button
                                type="button"
                                size="icon"
                                variant={selected.italic ? 'default' : 'outline'}
                                aria-label="Italic"
                                aria-pressed={selected.italic}
                                onClick={() => editor.updateText(selected, { italic: !selected.italic })}
                            >
                                <TextItalic className="h-4 w-4" weight="duotone" />
                            </Button>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                type="color"
                                aria-label="Custom text color"
                                value={selected.color}
                                onChange={(e) => editor.updateText(selected, { color: e.target.value })}
                                className="size-11 cursor-pointer rounded-full border-0 bg-transparent p-0"
                            />
                            {TEXT_COLORS.map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-label={`Text color ${value}`}
                                    aria-pressed={selected.color === value}
                                    onClick={() => editor.updateText(selected, { color: value })}
                                    className={cn(
                                        'size-11 rounded-full border-2 border-white transition-shadow',
                                        selected.color === value
                                            ? 'ring-2 ring-primary ring-offset-1'
                                            : 'ring-1 ring-gray-300',
                                    )}
                                    style={{ backgroundColor: value }}
                                />
                            ))}
                        </div>
                    </section>
                )}

                <section className="space-y-3 border-t pt-4">
                    <h3 className="text-sm font-medium text-gray-700">Pages ({pageOrder.length})</h3>
                    <ol className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                        {pageOrder.map((source, position) => (
                            <li
                                key={source}
                                className={cn(
                                    'flex items-center justify-between rounded-xl border p-1.5',
                                    source === pageIndex ? 'border-primary bg-primary-50' : 'border-gray-200',
                                )}
                            >
                                <button
                                    type="button"
                                    aria-current={source === pageIndex ? 'page' : undefined}
                                    className="min-h-11 flex-1 px-2 text-left text-sm"
                                    onClick={() => editor.setPageIndex(source)}
                                >
                                    Page {position + 1}
                                    {source !== position && (
                                        <span className="ml-2 text-xs text-gray-600">was {source + 1}</span>
                                    )}
                                    {(editor.rotations[source] ?? 0) > 0 && (
                                        <span className="ml-2 text-xs text-gray-600">{editor.rotations[source]}°</span>
                                    )}
                                </button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-11"
                                    aria-label={`Rotate page ${position + 1} clockwise`}
                                    onClick={() => editor.rotatePage(source)}
                                >
                                    <ArrowClockwise className="h-4 w-4" weight="duotone" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-11"
                                    aria-label={`Move page ${position + 1} up`}
                                    disabled={position === 0}
                                    onClick={() => editor.movePage(position, -1)}
                                >
                                    <ArrowUp className="h-4 w-4" weight="duotone" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-11"
                                    aria-label={`Move page ${position + 1} down`}
                                    disabled={position === pageOrder.length - 1}
                                    onClick={() => editor.movePage(position, 1)}
                                >
                                    <ArrowDown className="h-4 w-4" weight="duotone" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-11 hover:bg-error-50 hover:text-error-600"
                                    aria-label={`Delete page ${position + 1}`}
                                    disabled={pageOrder.length === 1}
                                    onClick={() => editor.removePage(source)}
                                >
                                    <Trash className="h-4 w-4" weight="duotone" />
                                </Button>
                            </li>
                        ))}
                    </ol>
                </section>

                <div className="mt-auto space-y-3 border-t pt-4">
                    <Button className="h-12 w-full text-base" onClick={editor.download} disabled={editor.isSaving}>
                        {editor.isSaving ? (
                            'Saving...'
                        ) : (
                            <>
                                <DownloadSimple className="mr-2 h-5 w-5" weight="duotone" />
                                Download PDF
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
