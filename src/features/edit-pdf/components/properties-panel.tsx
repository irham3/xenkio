import { useRef, useState, type ReactNode } from 'react';
import {
    Copy,
    Minus,
    Plus,
    ListBullets,
    ListNumbers,
    TextAlignCenter,
    TextAlignLeft,
    TextAlignRight,
    TextB,
    TextItalic,
    TextStrikethrough,
    TextSubscript,
    TextSuperscript,
    TextUnderline,
    Trash,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { DownloadRows } from '@/components/tools/download-rows';
import { OCR_LANGUAGES } from '@/features/pdf-to-word/utils/ocr';
import { ocrDownloadId } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import type { useEditPdf } from '../hooks/use-edit-pdf';
import { cleanUrl } from '../lib/links';
import type { LinkItem } from '../types';
import { FIGURES, PEN_WIDTHS, STANDARD_FONTS, TEXT_COLORS, type TextItem } from '../types';
import { LINE_HEIGHT, MAX_SIZE, MIN_SIZE, isCustom } from '../lib/text';
import { commandPatch, hasBullets, hasNumbers, type TextCommand } from '../lib/text-format';
import { canListSystemFonts } from '../hooks/use-edit-pdf';
import { InfoDialog } from './info-dialog';
import { Slider } from '@/components/ui/slider';

type Editor = ReturnType<typeof useEditPdf>;

function Swatches({
    value,
    label,
    onPick,
    colors = TEXT_COLORS,
}: {
    value: string;
    label: string;
    onPick: (color: string) => void;
    colors?: readonly string[];
}) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            <input
                type="color"
                aria-label={`Custom ${label} color`}
                value={value}
                onChange={(e) => onPick(e.target.value)}
                className="size-9 cursor-pointer rounded-full border-0 bg-transparent p-0"
            />
            {colors.map((color) => (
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

const HIGHLIGHT_COLORS = ['#fde047', '#86efac', '#67e8f9', '#f9a8d4'] as const;
const LINE_SPACINGS = [0.9, 1, 1.15, 1.5, 2, 2.5, 3];
const ALIGNMENTS = [
    { value: 'left', label: 'Align left', Icon: TextAlignLeft },
    { value: 'center', label: 'Align center', Icon: TextAlignCenter },
    { value: 'right', label: 'Align right', Icon: TextAlignRight },
] as const;
const SHORTCUT_HINT: Partial<Record<TextCommand, string>> = {
    'align-left': 'Ctrl+L',
    'align-center': 'Ctrl+E',
    'align-right': 'Ctrl+R',
};

const SIZE_PRESETS = [8, 10, 12, 14, 18, 24, 36, 48, 72];
const UPLOAD = '__upload';
const SYSTEM = '__system';

/** `Calibri-Bold` or `TimesNewRomanPS` as words. */
const readable = (name: string) =>
    name
        .replace(/[-_,]/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/(MT|PS)\b/g, '')
        .trim();

function StyleButton({
    label,
    active,
    disabled,
    title,
    onClick,
    children,
}: {
    label: string;
    active: boolean;
    disabled?: boolean;
    title?: string;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <Button
            type="button"
            size="icon"
            variant={active ? 'default' : 'outline'}
            aria-label={label}
            aria-pressed={active}
            disabled={disabled}
            title={title ?? label}
            onClick={onClick}
        >
            {children}
        </Button>
    );
}

function TextProps({ item, editor }: { item: TextItem; editor: Editor }) {
    const fontInput = useRef<HTMLInputElement>(null);
    const custom = isCustom(item.family);
    const match = item.detectedFont ? editor.matchSystemFont(item.detectedFont) : -1;
    const apply = (command: TextCommand) => editor.updateText(item, commandPatch(item, command));

    const choose = async (value: string) => {
        if (value === UPLOAD) return fontInput.current?.click();
        if (value === SYSTEM) return void editor.showSystemFonts();
        const family = await editor.resolveFont(value);
        if (family) editor.updateText(item, { family });
    };

    return (
        <section className="space-y-3">
            <h3 className="text-sm font-medium text-gray-700">Text</h3>
            <Button type="button" variant="outline" className="w-full" onClick={() => editor.setEditingId(item.id)}>
                Edit text
            </Button>

            <div className="space-y-1.5">
                <Label htmlFor="edit-pdf-font">Font</Label>
                <select
                    id="edit-pdf-font"
                    value={item.family}
                    onChange={(e) => void choose(e.target.value)}
                    className="field w-full text-sm"
                >
                    <optgroup label="PDF fonts">
                        {STANDARD_FONTS.map(({ value, label }) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </optgroup>
                    {editor.customFonts.length > 0 && (
                        <optgroup label="Added fonts">
                            {editor.customFonts.map((font) => (
                                <option key={font.id} value={`custom:${font.id}`}>
                                    {font.name}
                                </option>
                            ))}
                        </optgroup>
                    )}
                    {editor.systemFonts.length > 0 && (
                        <optgroup label="On this computer">
                            {editor.systemFonts.map((font, i) => (
                                <option key={font.fullName} value={`system:${i}`}>
                                    {font.fullName}
                                </option>
                            ))}
                        </optgroup>
                    )}
                    <optgroup label="More">
                        <option value={UPLOAD}>Add a font file...</option>
                        {canListSystemFonts() && editor.systemFonts.length === 0 && (
                            <option value={SYSTEM}>Show fonts on this computer...</option>
                        )}
                    </optgroup>
                </select>
                {item.detectedFont && (
                    <p className="text-xs text-gray-600">
                        The PDF uses {readable(item.detectedFont)}.
                        {match >= 0 ? (
                            <Button
                                type="button"
                                variant="link"
                                className="ml-1 h-auto p-0 text-xs"
                                onClick={() => void choose(`system:${match}`)}
                            >
                                Use it
                            </Button>
                        ) : !custom && canListSystemFonts() && editor.systemFonts.length === 0 ? (
                            <Button
                                type="button"
                                variant="link"
                                className="ml-1 h-auto p-0 text-xs"
                                onClick={() => void editor.showSystemFonts()}
                            >
                                Look for it on this computer
                            </Button>
                        ) : null}
                    </p>
                )}
                <input
                    ref={fontInput}
                    type="file"
                    accept=".ttf,.otf,.woff,.woff2"
                    className="sr-only"
                    tabIndex={-1}
                    aria-label="Choose a font file"
                    onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        const family = file && (await editor.addFontFile(file));
                        if (family) editor.updateText(item, { family });
                    }}
                />
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="edit-pdf-size">Size (pt)</Label>
                <div className="flex items-center gap-1.5">
                    <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        aria-label="Smaller"
                        onClick={() => editor.updateText(item, { size: Math.max(MIN_SIZE, Math.round(item.size) - 1) })}
                    >
                        <Minus className="size-4" weight="bold" />
                    </Button>
                    <Input
                        id="edit-pdf-size"
                        type="number"
                        list="edit-pdf-sizes"
                        min={MIN_SIZE}
                        max={MAX_SIZE}
                        className="text-center"
                        value={Math.round(item.size * 10) / 10}
                        onChange={(e) => {
                            const size = Number(e.target.value);
                            if (size > 0) editor.updateText(item, { size });
                        }}
                    />
                    <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        aria-label="Larger"
                        onClick={() => editor.updateText(item, { size: Math.min(MAX_SIZE, Math.round(item.size) + 1) })}
                    >
                        <Plus className="size-4" weight="bold" />
                    </Button>
                    <datalist id="edit-pdf-sizes">
                        {SIZE_PRESETS.map((size) => (
                            <option key={size} value={size} />
                        ))}
                    </datalist>
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                <StyleButton
                    label="Bold"
                    active={item.bold}
                    disabled={custom}
                    title={custom ? 'Added fonts have one style. Add the bold file as its own font.' : 'Bold (Ctrl+B)'}
                    onClick={() => editor.updateText(item, { bold: !item.bold })}
                >
                    <TextB className="size-4" weight="bold" />
                </StyleButton>
                <StyleButton
                    label="Italic"
                    active={item.italic}
                    disabled={custom}
                    title={
                        custom ? 'Added fonts have one style. Add the italic file as its own font.' : 'Italic (Ctrl+I)'
                    }
                    onClick={() => editor.updateText(item, { italic: !item.italic })}
                >
                    <TextItalic className="size-4" weight="bold" />
                </StyleButton>
                <StyleButton
                    label="Underline"
                    title="Underline (Ctrl+U)"
                    active={Boolean(item.underline)}
                    onClick={() => editor.updateText(item, { underline: !item.underline })}
                >
                    <TextUnderline className="size-4" weight="bold" />
                </StyleButton>
                <StyleButton
                    label="Strikethrough"
                    title="Strikethrough (Ctrl+Shift+X)"
                    active={Boolean(item.strike)}
                    onClick={() => editor.updateText(item, { strike: !item.strike })}
                >
                    <TextStrikethrough className="size-4" weight="bold" />
                </StyleButton>
            </div>
            <Swatches value={item.color} label="Text" onPick={(color) => editor.updateText(item, { color })} />

            <div className="space-y-1.5">
                <Label>Highlight</Label>
                <div className="flex items-center gap-2">
                    <Swatches
                        value={item.highlight ?? '#fde047'}
                        label="Highlight"
                        colors={HIGHLIGHT_COLORS}
                        onPick={(highlight) => editor.updateText(item, { highlight })}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!item.highlight}
                        onClick={() => editor.updateText(item, { highlight: undefined })}
                    >
                        None
                    </Button>
                </div>
            </div>

            <div className="space-y-1.5 border-t border-gray-200 pt-3">
                <Label>Paragraph</Label>
                <div className="flex flex-wrap gap-2">
                    {ALIGNMENTS.map(({ value, label, Icon }) => (
                        <StyleButton
                            key={value}
                            label={label}
                            title={`${label} (${SHORTCUT_HINT[`align-${value}` as TextCommand]})`}
                            active={(item.align ?? 'left') === value}
                            onClick={() => apply(`align-${value}` as TextCommand)}
                        >
                            <Icon className="size-4" weight="bold" />
                        </StyleButton>
                    ))}
                    <StyleButton
                        label="Bullet list"
                        title="Bullet list (Ctrl+Shift+L)"
                        active={hasBullets(item.text)}
                        onClick={() => apply('bullets')}
                    >
                        <ListBullets className="size-4" weight="bold" />
                    </StyleButton>
                    <StyleButton
                        label="Numbered list"
                        title="Numbered list (Ctrl+Shift+7)"
                        active={hasNumbers(item.text)}
                        onClick={() => apply('numbers')}
                    >
                        <ListNumbers className="size-4" weight="bold" />
                    </StyleButton>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                        <Label htmlFor="edit-pdf-spacing" className="text-xs text-gray-600">
                            Line spacing
                        </Label>
                        <select
                            id="edit-pdf-spacing"
                            className="field w-full text-sm"
                            value={String(Math.round(((item.lineHeight ?? LINE_HEIGHT) / LINE_HEIGHT) * 100) / 100)}
                            onChange={(e) =>
                                editor.updateText(item, { lineHeight: Number(e.target.value) * LINE_HEIGHT })
                            }
                        >
                            {LINE_SPACINGS.map((value) => (
                                <option key={value} value={value}>
                                    {value.toFixed(value % 1 ? 2 : 1)}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="edit-pdf-tracking" className="text-xs text-gray-600">
                            Letter spacing (pt)
                        </Label>
                        <Input
                            id="edit-pdf-tracking"
                            type="number"
                            step={0.5}
                            min={-2}
                            max={20}
                            value={item.letterSpacing ?? 0}
                            onChange={(e) => {
                                const value = Number(e.target.value);
                                if (Number.isFinite(value)) {
                                    editor.updateText(item, { letterSpacing: value || undefined });
                                }
                            }}
                        />
                    </div>
                </div>
            </div>

            <div className="space-y-1.5 border-t border-gray-200 pt-3">
                <Label>Character</Label>
                <div className="flex flex-wrap gap-2">
                    <StyleButton
                        label="Superscript"
                        title="Superscript (Ctrl+Shift+=)"
                        active={item.script === 'super'}
                        onClick={() => apply('superscript')}
                    >
                        <TextSuperscript className="size-4" weight="bold" />
                    </StyleButton>
                    <StyleButton
                        label="Subscript"
                        title="Subscript (Ctrl+=, while typing)"
                        active={item.script === 'sub'}
                        onClick={() => apply('subscript')}
                    >
                        <TextSubscript className="size-4" weight="bold" />
                    </StyleButton>
                    <Button type="button" variant="outline" size="sm" onClick={() => apply('upper')}>
                        AA
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => apply('cycle-case')}>
                        Aa
                    </Button>
                </div>
                <div className="space-y-1">
                    <Label id="edit-pdf-opacity-label" className="text-xs text-gray-600">
                        Opacity {Math.round((item.opacity ?? 1) * 100)}%
                    </Label>
                    <Slider
                        aria-labelledby="edit-pdf-opacity-label"
                        min={10}
                        max={100}
                        step={5}
                        value={[Math.round((item.opacity ?? 1) * 100)]}
                        onValueChange={([v]) => {
                            const opacity = v / 100;
                            editor.updateText(item, { opacity: opacity === 1 ? undefined : opacity });
                        }}
                    />
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => apply('clear')}>
                    Clear formatting (Ctrl+Space)
                </Button>
            </div>
        </section>
    );
}

function EraseOption({ editor }: { editor: Editor }) {
    return (
        <section className="space-y-2 border-t border-gray-200 pt-4">
            <div className="flex items-start justify-between gap-2">
                <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink">
                    <input
                        type="checkbox"
                        className="mt-0.5 size-5 shrink-0 accent-primary"
                        checked={editor.eraseOriginal}
                        onChange={(e) => editor.setEraseOriginal(e.target.checked)}
                    />
                    <span>Erase the original from the file</span>
                </label>
                <InfoDialog title="Erase the original" label="About erasing the original">
                    <p>
                        Without this, a changed line or a solid box only covers what is under it. The old text is still
                        in the file and can be copied.
                    </p>
                    <p>
                        With it on, every page that has a changed line or a solid box is saved as a picture with those
                        spots painted over, and the file is rebuilt so the old text is not kept anywhere. Your new text
                        is still real text.
                    </p>
                    <p>
                        The other text on those pages becomes part of the picture, so it can no longer be selected or
                        searched, and links and form fields on them are lost.
                    </p>
                </InfoDialog>
            </div>
            <p className="text-xs text-gray-600">
                {editor.eraseOriginal
                    ? 'Pages with changes become pictures.'
                    : 'Off: old text stays in the file under the cover.'}
            </p>
        </section>
    );
}

function FindInPictures({ editor }: { editor: Editor }) {
    const [language, setLanguage] = useState<string>(OCR_LANGUAGES[0].value);
    const languageSaved = useDownloaded(ocrDownloadId(language));
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-gray-700">Text in pictures</h4>
                <InfoDialog title="Text in pictures and scans" label="About text in pictures">
                    <p>
                        Text that is part of a picture or a scan is not a line you can click yet. Reading the page finds
                        it, and then it can be changed like any other line.
                    </p>
                    <p>
                        Each language is a separate download that you start yourself. The file itself is never uploaded.
                    </p>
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
                disabled={editor.isScanning || !editor.runs || !languageSaved}
                onClick={() => void editor.scanImages(language)}
            >
                {editor.isScanning
                    ? 'Reading the page...'
                    : editor.scanned
                      ? 'Read this page again'
                      : 'Find text in pictures'}
            </Button>
            <DownloadRows ids={[ocrDownloadId(language)]} compact />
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
                    {only.redact && (
                        <p className="text-sm text-gray-600">
                            Redaction. What is under it is removed from the saved file, and the page is saved as a
                            picture. Anything you added under it is removed too.
                        </p>
                    )}
                    {!only.multiply && !only.redact && (
                        <p className="text-sm text-gray-600">
                            Hides on screen only. The text underneath stays in the file.
                        </p>
                    )}
                </section>
            )}

            {!editor.drawMode && only?.kind === 'figure' && (
                <section className="space-y-2">
                    <h3 className="text-sm font-medium text-gray-700">{FIGURES[only.figure].label}</h3>
                    <Swatches
                        value={only.color}
                        label="Line"
                        onPick={(color) => editor.updateItem(only.id, { color }, `color:${only.id}`)}
                    />
                    <div className="flex gap-1.5">
                        {PEN_WIDTHS.map(({ label, value }) => (
                            <Button
                                key={label}
                                type="button"
                                size="sm"
                                variant={only.width === value ? 'default' : 'outline'}
                                aria-pressed={only.width === value}
                                onClick={() => editor.updateItem(only.id, { width: value }, `width:${only.id}`)}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                    {(only.figure === 'line' || only.figure === 'arrow') && (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => editor.updateItem(only.id, { flip: !only.flip })}
                        >
                            Flip direction
                        </Button>
                    )}
                </section>
            )}

            {!editor.drawMode && only?.kind === 'link' && <LinkProps key={only.id} item={only} editor={editor} />}

            {!editor.drawMode && only?.kind === 'note' && (
                <section className="space-y-2">
                    <h3 className="text-sm font-medium text-gray-700">Comment</h3>
                    <textarea
                        aria-label="Comment text"
                        rows={4}
                        value={only.text}
                        placeholder="Write a comment"
                        className="w-full resize-y rounded-2xl border border-gray-300 bg-surface p-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
                        onChange={(e) => editor.updateItem(only.id, { text: e.target.value }, `note:${only.id}`)}
                    />
                    <p className="text-sm text-gray-600">Saved as a note that other PDF readers list as a comment.</p>
                </section>
            )}

            {!editor.drawMode && chosen.length > 0 && (
                <section className="space-y-2">
                    <h3 className="text-sm font-medium text-gray-700">
                        {chosen.length > 1 ? `${chosen.length} selected` : 'Selected'}
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                        <Button type="button" variant="outline" onClick={editor.duplicate}>
                            <Copy className="mr-2 size-4" weight="bold" />
                            Duplicate
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            className="hover:bg-error-50 hover:text-error-600"
                            onClick={editor.removeSelected}
                        >
                            <Trash className="mr-2 size-4" weight="bold" />
                            Delete
                        </Button>
                    </div>
                </section>
            )}

            {editor.canErase && <EraseOption editor={editor} />}

            {editor.cropMode && (
                <section className="space-y-2">
                    <h3 className="text-sm font-medium text-gray-700">Crop page</h3>
                    <p className="text-sm leading-relaxed text-gray-600">
                        Drag on the page to choose the area to keep. The rest is hidden, not removed from the file.
                        Redact it if it must be gone.
                    </p>
                    {editor.crop && (
                        <div className="grid grid-cols-2 gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => editor.setCrop(editor.pageKey, null)}
                            >
                                Remove crop
                            </Button>
                            <Button type="button" variant="outline" onClick={editor.cropAll}>
                                All pages
                            </Button>
                        </div>
                    )}
                </section>
            )}

            {editor.markup && (
                <p className="text-sm leading-relaxed text-gray-600">
                    Click a line of text to mark it. Click the tool again to stop.
                </p>
            )}

            {editor.forms.fields.length > 0 && !editor.markup && (
                <p className="text-sm leading-relaxed text-gray-600">
                    This page has {editor.forms.fields.length} form field{editor.forms.fields.length === 1 ? '' : 's'}.
                    Fill them in on the page.
                </p>
            )}

            {!editor.textMode && !editor.drawMode && !editor.markup && !editor.cropMode && chosen.length === 0 && (
                <p className="text-sm leading-relaxed text-gray-600">
                    Select something to change it. Double-click the page to add text, or right-click for more actions.
                </p>
            )}
        </div>
    );
}

/** Where a link goes: a web or email address, or one of the pages of this document. */
function LinkProps({ item, editor }: { item: LinkItem; editor: Editor }) {
    const { target } = item;
    const [draft, setDraft] = useState(target.type === 'url' ? target.url : '');
    const bad = target.type === 'url' && draft.trim() !== '' && cleanUrl(draft) === null;
    const position = target.type === 'page' ? editor.refs.findIndex((ref) => ref.key === target.key) : -1;
    const set = (next: LinkItem['target']) => editor.updateItem(item.id, { target: next }, `link:${item.id}`);
    return (
        <section className="space-y-2">
            <h3 className="text-sm font-medium text-gray-700">Link</h3>
            <div className="grid grid-cols-2 gap-1.5">
                <Button
                    type="button"
                    size="sm"
                    variant={target.type === 'url' ? 'default' : 'outline'}
                    onClick={() => set({ type: 'url', url: cleanUrl(draft) ?? '' })}
                >
                    Web address
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant={target.type === 'page' ? 'default' : 'outline'}
                    onClick={() => set({ type: 'page', key: editor.pageKey })}
                >
                    A page
                </Button>
            </div>
            {target.type === 'url' ? (
                <>
                    <input
                        aria-label="Web or email address"
                        aria-invalid={bad}
                        placeholder="example.com or name@example.com"
                        value={draft}
                        className="h-10 w-full rounded-full border border-gray-300 bg-surface px-4 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
                        onChange={(e) => {
                            setDraft(e.target.value);
                            set({ type: 'url', url: cleanUrl(e.target.value) ?? '' });
                        }}
                    />
                    {bad && <p className="text-sm text-error-600">Only web and email addresses can be linked.</p>}
                </>
            ) : (
                <label className="flex items-center gap-2 text-sm text-gray-700">
                    Go to page
                    <input
                        type="number"
                        min={1}
                        max={editor.refs.length}
                        aria-label="Page to go to"
                        value={position + 1 || ''}
                        className="h-10 w-20 rounded-full border border-gray-300 bg-surface px-3 text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
                        onChange={(e) => {
                            const ref = editor.refs[Math.round(Number(e.target.value)) - 1];
                            if (ref) set({ type: 'page', key: ref.key });
                        }}
                    />
                    <span>of {editor.refs.length}</span>
                </label>
            )}
            <p className="text-sm text-gray-600">
                The area is clickable in the saved file. It is not drawn on the page.
            </p>
        </section>
    );
}
