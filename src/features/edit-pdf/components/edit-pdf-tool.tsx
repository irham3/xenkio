import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { toast } from 'sonner';
import { useDropzone } from 'react-dropzone';
import { Plus, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DriveLinkImport } from '@/components/shared';
import { useEditPdf } from '../hooks/use-edit-pdf';
import { ContextMenu, type MenuEntry } from './context-menu';
import { FindBar } from './find-bar';
import { PageStrip } from './page-strip';
import { PdfViewer, type MenuTarget } from './pdf-viewer';
import { PropertiesPanel } from './properties-panel';
import { Toolbar } from './toolbar';
import { commandPatch, textShortcut } from '../lib/text-format';
import type { TextItem } from '../types';

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4;
const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
const NUDGE: Record<string, [number, number]> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};

/** True for a field the user is typing into, where shortcuts must leave the keys alone. */
const isTyping = (target: EventTarget) =>
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

export function EditPdfTool() {
    const editor = useEditPdf();
    const { pdf, selectedIds } = editor;
    const root = useRef<HTMLDivElement>(null);
    const scroller = useRef<HTMLDivElement>(null);
    const imageInput = useRef<HTMLInputElement>(null);
    const pdfInput = useRef<HTMLInputElement>(null);
    const [zoom, setZoom] = useState(1);
    const [menu, setMenu] = useState<MenuTarget | null>(null);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (files: File[]) => {
            if (files[0]) editor.openFile(files[0]);
        },
        onDropRejected: () => toast.error('Choose a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
    });

    // Pinch and Ctrl + wheel zoom the page instead of the browser.
    const hasPdf = Boolean(pdf);
    useEffect(() => {
        const box = scroller.current;
        if (!box) return;
        const wheel = (e: WheelEvent) => {
            if (!e.ctrlKey) return;
            e.preventDefault();
            setZoom((z) => clampZoom(z * Math.exp(-e.deltaY * 0.01)));
        };
        box.addEventListener('wheel', wheel, { passive: false });
        return () => box.removeEventListener('wheel', wheel);
    }, [hasPdf]);

    if (!pdf) {
        return (
            <div className="mx-auto w-full max-w-4xl">
                <div
                    {...getRootProps()}
                    className={cn('dropzone cursor-pointer px-6 py-12', isDragActive && 'border-primary bg-primary-50')}
                >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center justify-center gap-4 text-center">
                        <UploadSimple className="size-10 text-brand" weight="duotone" />
                        <div className="space-y-2">
                            <p className="text-lg font-semibold text-ink">
                                {isDragActive ? 'Drop your PDF here' : 'Select PDF file'}
                            </p>
                            <p className="text-gray-600">or drag and drop it here</p>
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
                <DriveLinkImport onFile={editor.openFile} disabled={editor.isLoading} />
            </div>
        );
    }

    const page = editor.pages[editor.pageKey];
    const ref = editor.currentRef;
    if (!page || !ref) return null;

    /** Word-style formatting keys: the text being typed in, or else every selected text box. */
    const formatText = (e: KeyboardEvent) => {
        const command = textShortcut(e);
        if (!command) return false;
        const editing = editor.editingId !== null;
        if (command === 'subscript' && !editing) return false; // Ctrl + = zooms in outside a text box.
        const targets = editor.items.filter(
            (item): item is TextItem =>
                item.kind === 'text' && (editing ? item.id === editor.editingId : selectedIds.includes(item.id)),
        );
        if (targets.length === 0) return false;
        for (const item of targets) editor.updateText(item, commandPatch(item, command));
        return true;
    };

    const onKeyDown = (e: KeyboardEvent) => {
        if (e.defaultPrevented) return;
        const mod = e.metaKey || e.ctrlKey;
        const key = e.key.toLowerCase();
        if (mod && key === 'f') {
            editor.find.show();
            e.preventDefault();
            return;
        }
        if (mod && key === 's' && !e.shiftKey) {
            if (!editor.isSaving) void editor.download();
            e.preventDefault();
            return;
        }
        if (formatText(e)) {
            e.preventDefault();
            return;
        }
        const inline = e.target instanceof HTMLElement && e.target.closest('[data-inline-text]');
        if (isTyping(e.target) && !(inline && mod && (key === 'z' || key === 'y'))) return;

        if (mod) {
            if (key === 'z') (e.shiftKey ? editor.redo : editor.undo)();
            else if (key === 'y') editor.redo();
            else if (key === 'a') editor.selectAll();
            else if (key === 'd') editor.duplicate();
            else if (key === '=' || key === '+') setZoom((z) => clampZoom(z + 0.25));
            else if (key === '-') setZoom((z) => clampZoom(z - 0.25));
            else if (key === '0') setZoom(1);
            else return; // Copy, cut and paste come from the browser's clipboard events.
        } else if (key === 'delete' || key === 'backspace') editor.removeSelected();
        else if (NUDGE[e.key] && selectedIds.length > 0) {
            const step = e.shiftKey ? 10 : 1;
            editor.moveItems(selectedIds, NUDGE[e.key][0] * step, NUDGE[e.key][1] * step);
        } else if (key === 'enter' && selectedIds.length === 1) editor.setEditingId(selectedIds[0]);
        else if (key === 'escape') editor.select([]);
        else if (key === 'pagedown') editor.goToPosition(editor.position + 2);
        else if (key === 'pageup') editor.goToPosition(editor.position);
        else if (key === 'home') editor.goToPosition(1);
        else if (key === 'end') editor.goToPosition(editor.refs.length);
        else return;
        e.preventDefault();
    };

    /** Copy and cut also put the text on the system clipboard, which replaces any older picture there. */
    const onCopy = (e: ClipboardEvent, action: () => string | null) => {
        if (isTyping(e.target)) return;
        const text = action();
        if (text === null) return;
        e.clipboardData.setData('text/plain', text || ' ');
        e.preventDefault();
    };

    const onPaste = (e: ClipboardEvent) => {
        if (isTyping(e.target)) return;
        const picture = [...e.clipboardData.files].find((file) => file.type.startsWith('image/'));
        if (picture) void editor.addImage(picture);
        else if (!editor.paste()) return;
        e.preventDefault();
    };

    const chosen = editor.items.filter((item) => selectedIds.includes(item.id));
    const entries = (target: MenuTarget): MenuEntry[] =>
        target.id
            ? [
                  ...(chosen.length === 1 && chosen[0].kind === 'text'
                      ? [{ label: 'Edit text', hint: 'Enter', run: () => editor.setEditingId(chosen[0].id) }]
                      : []),
                  { label: 'Duplicate', hint: 'Ctrl+D', run: editor.duplicate },
                  { label: 'Copy', hint: 'Ctrl+C', run: () => void editor.copy() },
                  { label: 'Cut', hint: 'Ctrl+X', run: editor.cut },
                  { label: 'Delete', hint: 'Del', danger: true, run: editor.removeSelected },
                  'separator',
                  { label: 'Bring to front', run: () => editor.arrange(true) },
                  { label: 'Send to back', run: () => editor.arrange(false) },
              ]
            : [
                  {
                      label: 'Paste here',
                      hint: 'Ctrl+V',
                      disabled: !editor.canPaste,
                      run: () => void editor.paste(target),
                  },
                  { label: 'Add text here', run: () => editor.addText(target) },
                  { label: 'Select all on this page', hint: 'Ctrl+A', run: editor.selectAll },
                  'separator',
                  { label: 'Rotate page', run: () => editor.rotatePage(editor.pageKey) },
                  { label: 'Insert blank page after', run: editor.addBlankPage },
                  { label: 'Duplicate page', run: () => editor.duplicatePage(editor.pageKey) },
                  {
                      label: 'Delete page',
                      danger: true,
                      disabled: editor.refs.length === 1,
                      run: () => editor.removePage(editor.pageKey),
                  },
              ];

    return (
        <div
            ref={root}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            onCopy={(e) => onCopy(e, editor.copy)}
            onCut={(e) => onCopy(e, editor.cut)}
            onPaste={onPaste}
            className={cn(
                'flex flex-col overflow-hidden bg-washi-deep outline-none',
                'edit-pdf-panel panel h-[calc(100vh-8rem)] min-h-[640px]',
            )}
        >
            <Toolbar
                editor={editor}
                zoom={zoom}
                onZoom={(z) => setZoom(clampZoom(z))}
                onPickImage={() => imageInput.current?.click()}
                onPickPdf={() => pdfInput.current?.click()}
            />
            {editor.find.open && <FindBar find={editor.find} onRedact={editor.redactMatches} />}
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <aside className="hidden w-36 shrink-0 border-r border-gray-200 bg-surface lg:block">
                    <PageStrip
                        sources={editor.sources}
                        refs={editor.refs}
                        pages={editor.pages}
                        rotations={editor.rotations}
                        currentKey={editor.pageKey}
                        onGo={editor.setPageKey}
                        onRotate={editor.rotatePage}
                        onDuplicate={editor.duplicatePage}
                        onMove={editor.movePage}
                        onReorder={editor.reorderPage}
                        onRemove={editor.removePage}
                    />
                </aside>
                <div ref={scroller} data-lenis-prevent className="min-h-0 min-w-0 flex-1 overflow-auto p-4 md:p-6">
                    <PdfViewer
                        source={editor.sources[ref.source]}
                        pageRef={ref}
                        page={page}
                        rotation={editor.rotations[ref.key] ?? 0}
                        zoom={zoom}
                        items={editor.items}
                        selectedIds={selectedIds}
                        editingId={editor.editingId}
                        runs={editor.runs}
                        textMode={editor.textMode}
                        markup={editor.markup}
                        crop={editor.crop}
                        cropMode={editor.cropMode}
                        stamps={editor.stampPreview}
                        onCrop={editor.cropTo}
                        fields={editor.forms.fields}
                        formValues={editor.forms.values}
                        matches={editor.find.matches}
                        activeMatch={editor.find.matches[editor.find.active]}
                        onFormChange={editor.forms.setValue}
                        onMarkRun={editor.markRun}
                        pen={
                            editor.drawMode
                                ? { color: editor.penColor, width: editor.penWidth, onStroke: editor.addInk }
                                : undefined
                        }
                        onEditRun={editor.editRun}
                        onSelect={(ids, additive) => (additive ? editor.select(ids, true) : editor.select(ids))}
                        onToggle={editor.toggle}
                        onMove={editor.moveItems}
                        onResize={editor.resizeItem}
                        onUpdateText={(item, patch) => editor.updateText(item, patch)}
                        onRemove={editor.removeItems}
                        onEdit={editor.setEditingId}
                        onEndEdit={editor.endEditing}
                        onAddTextAt={editor.addText}
                        onMenu={(target) => {
                            if (target.id && !selectedIds.includes(target.id)) editor.select([target.id]);
                            setMenu(target);
                        }}
                    />
                </div>
                <aside className="max-h-48 shrink-0 border-t border-gray-200 bg-surface lg:max-h-none lg:w-64 lg:border-l lg:border-t-0">
                    <PropertiesPanel editor={editor} />
                </aside>
            </div>

            {menu && (
                <ContextMenu x={menu.clientX} y={menu.clientY} entries={entries(menu)} onClose={() => setMenu(null)} />
            )}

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
            <input
                ref={pdfInput}
                type="file"
                accept="application/pdf"
                className="sr-only"
                tabIndex={-1}
                aria-label="Choose a PDF to take pages from"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void editor.addPagesFrom(file);
                    e.target.value = '';
                }}
            />
        </div>
    );
}
