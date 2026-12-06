import { useRef, useState, type ReactNode } from 'react';
import {
    ArrowClockwise,
    LinkSimple,
    Crop as CropIcon,
    EyeSlash,
    ChatCircleText,
    MagnifyingGlass,
    TextStrikethrough,
    TextUnderline,
    ArrowUpRight,
    Circle,
    LineSegment,
    Rectangle,
    ArrowCounterClockwise,
    ArrowArcLeft,
    ArrowArcRight,
    CaretLeft,
    CaretRight,
    CornersIn,
    CornersOut,
    CursorText,
    DownloadSimple,
    FilePlus,
    FileArrowUp,
    HighlighterCircle,
    Image as ImageIcon,
    MagnifyingGlassMinus,
    MagnifyingGlassPlus,
    PencilSimpleLine,
    Square,
    TextT,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { MarkupKind } from '../types';
import type { useEditPdf } from '../hooks/use-edit-pdf';
import { PasswordDialog } from './password-dialog';
import { SignatureDialog } from './signature-dialog';
import { StampsDialog } from './stamps-dialog';
import { InfoDialog } from './info-dialog';
import { Help } from './help';

type Editor = ReturnType<typeof useEditPdf>;

interface ToolbarProps {
    editor: Editor;
    zoom: number;
    onZoom: (zoom: number) => void;
    fullscreen: boolean;
    onFullscreen: () => void;
    onPickImage: () => void;
    onPickPdf: () => void;
}

function Tool({
    label,
    hint,
    pressed,
    disabled,
    onClick,
    children,
}: {
    label: string;
    hint?: string;
    pressed?: boolean;
    disabled?: boolean;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <Button
            type="button"
            variant={pressed ? 'default' : 'ghost'}
            size="icon"
            className="size-10"
            aria-label={label}
            aria-pressed={pressed}
            title={hint ? `${label} (${hint})` : label}
            disabled={disabled}
            onClick={onClick}
        >
            {children}
        </Button>
    );
}

const Divider = () => <span aria-hidden="true" className="mx-1 h-6 w-px bg-gray-200" />;
const icon = 'size-5';

/** Page number the user can type into: Enter jumps there, clamped to the pages that exist. */
function PageInput({ position, total, onGo }: { position: number; total: number; onGo: (n: number) => void }) {
    const [draft, setDraft] = useState<string | null>(null);
    const input = useRef<HTMLInputElement>(null);
    const submit = () => {
        const n = Number(draft);
        if (draft !== null && Number.isFinite(n) && draft.trim() !== '') onGo(n);
        setDraft(null);
    };
    return (
        <label className="flex items-center gap-1.5 font-mono text-sm text-gray-600">
            <span className="sr-only">Go to page</span>
            <input
                ref={input}
                inputMode="numeric"
                aria-label="Go to page"
                title="Type a page number and press Enter"
                className="h-9 w-14 rounded-full border border-gray-300 bg-surface text-center text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={draft ?? String(position + 1)}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
                onBlur={submit}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        submit();
                        e.currentTarget.blur();
                    } else if (e.key === 'Escape') {
                        setDraft(null);
                        e.currentTarget.blur();
                    }
                    e.stopPropagation();
                }}
            />
            <span aria-live="polite">/ {total}</span>
        </label>
    );
}

export function Toolbar({ editor, zoom, onZoom, fullscreen, onFullscreen, onPickImage, onPickPdf }: ToolbarProps) {
    const { position, refs } = editor;
    const toggleMarkup = (kind: MarkupKind) => {
        editor.setMarkup(editor.markup === kind ? null : kind);
        editor.setCropMode(false);
        editor.setTextMode(false);
        editor.setDrawMode(false);
    };
    return (
        <div
            role="toolbar"
            aria-label="Editing tools"
            className="flex flex-wrap items-center gap-0.5 border-b border-gray-200 bg-surface px-2 py-1.5"
        >
            <Tool label="Undo" hint="Ctrl+Z" disabled={!editor.canUndo} onClick={editor.undo}>
                <ArrowArcLeft className={icon} weight="duotone" />
            </Tool>
            <Tool label="Redo" hint="Ctrl+Shift+Z" disabled={!editor.canRedo} onClick={editor.redo}>
                <ArrowArcRight className={icon} weight="duotone" />
            </Tool>
            <Divider />
            <Tool
                label="Edit existing text"
                pressed={editor.textMode}
                onClick={() => {
                    editor.setTextMode(!editor.textMode);
                    editor.setDrawMode(false);
                    editor.setMarkup(null);
                    editor.setCropMode(false);
                }}
            >
                <CursorText className={icon} weight="duotone" />
            </Tool>
            <Tool label="Add text" hint="or double-click the page" onClick={() => editor.addText()}>
                <TextT className={icon} weight="duotone" />
            </Tool>
            <Tool
                label="Find"
                hint="Ctrl+F"
                pressed={editor.find.open}
                onClick={editor.find.open ? editor.find.hide : editor.find.show}
            >
                <MagnifyingGlass className={icon} weight="duotone" />
            </Tool>
            <Tool label="Add image" onClick={onPickImage}>
                <ImageIcon className={icon} weight="duotone" />
            </Tool>
            <Tool label="Highlight" onClick={() => editor.addShape('highlight')}>
                <HighlighterCircle className={icon} weight="duotone" />
            </Tool>
            <Tool label="White box" onClick={() => editor.addShape('cover')}>
                <Square className={icon} weight="regular" />
            </Tool>
            <Tool label="Black box" onClick={() => editor.addShape('black')}>
                <Square className={icon} weight="fill" />
            </Tool>
            <Divider />
            <Tool label="Sticky note" onClick={editor.addNote}>
                <ChatCircleText className={icon} weight="duotone" />
            </Tool>
            <Tool
                label="Highlight text"
                hint="then click a line"
                pressed={editor.markup === 'highlight'}
                onClick={() => toggleMarkup('highlight')}
            >
                <HighlighterCircle className={icon} weight="fill" />
            </Tool>
            <Tool
                label="Underline text"
                hint="then click a line"
                pressed={editor.markup === 'underline'}
                onClick={() => toggleMarkup('underline')}
            >
                <TextUnderline className={icon} weight="duotone" />
            </Tool>
            <Tool
                label="Strike through text"
                hint="then click a line"
                pressed={editor.markup === 'strikeout'}
                onClick={() => toggleMarkup('strikeout')}
            >
                <TextStrikethrough className={icon} weight="duotone" />
            </Tool>
            <Divider />
            <Tool label="Rectangle outline" onClick={() => editor.addFigure('rect')}>
                <Rectangle className={icon} weight="regular" />
            </Tool>
            <Tool label="Ellipse outline" onClick={() => editor.addFigure('ellipse')}>
                <Circle className={icon} weight="regular" />
            </Tool>
            <Tool label="Line" onClick={() => editor.addFigure('line')}>
                <LineSegment className={icon} weight="regular" />
            </Tool>
            <Tool label="Arrow" onClick={() => editor.addFigure('arrow')}>
                <ArrowUpRight className={icon} weight="regular" />
            </Tool>
            <Tool
                label="Draw"
                pressed={editor.drawMode}
                onClick={() => {
                    editor.setDrawMode(!editor.drawMode);
                    editor.setTextMode(false);
                    editor.setMarkup(null);
                    editor.setCropMode(false);
                }}
            >
                <PencilSimpleLine className={icon} weight="duotone" />
            </Tool>
            <Divider />
            <Tool label="Redact" hint="removes what is under the box" onClick={editor.addRedaction}>
                <EyeSlash className={icon} weight="duotone" />
            </Tool>
            <Tool
                label="Crop page"
                hint="drag the area to keep"
                pressed={editor.cropMode}
                onClick={() => {
                    editor.setCropMode(!editor.cropMode);
                    editor.setTextMode(false);
                    editor.setDrawMode(false);
                    editor.setMarkup(null);
                }}
            >
                <CropIcon className={icon} weight="duotone" />
            </Tool>
            <StampsDialog stamps={editor.stamps} onChange={editor.setStamps} />
            <SignatureDialog onAdd={editor.addSignature} />
            <Tool label="Add link" hint="to a web address or a page" onClick={editor.addLink}>
                <LinkSimple className={icon} weight="duotone" />
            </Tool>
            <PasswordDialog password={editor.password} onChange={editor.setPassword} />
            <Divider />
            <Tool label="Rotate page" onClick={() => editor.rotatePage(editor.pageKey)}>
                <ArrowClockwise className={icon} weight="duotone" />
            </Tool>
            <Tool label="Insert blank page after this one" onClick={editor.addBlankPage}>
                <FilePlus className={icon} weight="duotone" />
            </Tool>
            <Tool label="Insert pages from another PDF" onClick={onPickPdf}>
                <FileArrowUp className={icon} weight="duotone" />
            </Tool>
            <Divider />
            <Tool
                label="Previous page"
                hint="PageUp"
                disabled={position === 0}
                onClick={() => editor.goToPosition(position)}
            >
                <CaretLeft className={icon} weight="duotone" />
            </Tool>
            <PageInput key={position} position={position} total={refs.length} onGo={editor.goToPosition} />
            <Tool
                label="Next page"
                hint="PageDown"
                disabled={position >= refs.length - 1}
                onClick={() => editor.goToPosition(position + 2)}
            >
                <CaretRight className={icon} weight="duotone" />
            </Tool>
            <Divider />
            <Tool label="Zoom out" hint="Ctrl -" disabled={zoom <= 0.25} onClick={() => onZoom(zoom - 0.25)}>
                <MagnifyingGlassMinus className={icon} weight="duotone" />
            </Tool>
            <button
                type="button"
                title="Fit to width"
                aria-label={`Zoom ${Math.round(zoom * 100)}%. Reset to fit width.`}
                className={cn('w-12 rounded-full py-1 text-center font-mono text-xs text-gray-600 hover:bg-washi-deep')}
                onClick={() => onZoom(1)}
            >
                {Math.round(zoom * 100)}%
            </button>
            <Tool label="Zoom in" hint="Ctrl +" disabled={zoom >= 4} onClick={() => onZoom(zoom + 0.25)}>
                <MagnifyingGlassPlus className={icon} weight="duotone" />
            </Tool>
            <Tool label={fullscreen ? 'Exit full screen' : 'Full screen'} pressed={fullscreen} onClick={onFullscreen}>
                {fullscreen ? (
                    <CornersIn className={icon} weight="duotone" />
                ) : (
                    <CornersOut className={icon} weight="duotone" />
                )}
            </Tool>
            <InfoDialog title="How this editor works" label="Help and shortcuts">
                <Help />
            </InfoDialog>
            <div className="ml-auto flex items-center gap-1">
                <Button
                    type="button"
                    variant="ghost"
                    className="h-10 text-error-600 hover:bg-error-50 hover:text-error-600"
                    onClick={editor.reset}
                >
                    <ArrowCounterClockwise className="mr-2 size-4" weight="duotone" />
                    Close
                </Button>
                <Button type="button" className="h-10" onClick={editor.download} disabled={editor.isSaving}>
                    <DownloadSimple className="mr-2 size-5" weight="duotone" />
                    {editor.isSaving ? 'Saving...' : 'Download'}
                </Button>
            </div>
        </div>
    );
}
