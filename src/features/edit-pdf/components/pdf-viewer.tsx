import { useEffect, useRef, useState, type PointerEvent } from 'react';
import Image from 'next/image';
import { ChatCircleText, LinkSimple } from '@phosphor-icons/react/dist/ssr';
import {
    BoxOverlay,
    PageCanvas,
    keepOnPage,
    type LoadedPdf,
    type PageInfo,
    type PlacedBox,
} from '@/features/sign-pdf/placement';
import type { Crop, EditItem, FigureItem, MarkupKind, PageRef, TextItem, TextRun } from '../types';
import { runArea } from '../lib/runs';
import { arrowHead } from '../lib/figure';
import { DrawLayer } from './draw-layer';
import { FormLayer } from './form-layer';
import { CropLayer, CropShade } from './crop-layer';
import type { FormField, FormValue } from '../lib/forms';
import type { FindMatch } from '../lib/search';
import {
    LINE_HEIGHT,
    MAX_SIZE,
    MIN_SIZE,
    decorationOf,
    fontStack,
    glyphSize,
    lineHeightOf,
    scriptShift,
} from '../lib/text';
import { textShortcut } from '../lib/text-format';

const MIN_BOX = { width: 8, height: 8 };
const LABELS = {
    text: 'Text',
    shape: 'Shape',
    image: 'Image',
    ink: 'Drawing',
    figure: 'Shape',
    note: 'Note',
    link: 'Link',
} as const;

export interface MenuTarget {
    /** The item under the pointer, if any. */
    id: string | null;
    clientX: number;
    clientY: number;
    /** The spot on the page, in points. */
    x: number;
    y: number;
}

interface PdfViewerProps {
    source: LoadedPdf;
    pageRef: PageRef;
    /** The page as displayed, with any turn applied. */
    page: PageInfo;
    rotation: number;
    zoom: number;
    items: EditItem[];
    selectedIds: string[];
    editingId: string | null;
    runs?: TextRun[];
    textMode: boolean;
    markup: MarkupKind | null;
    crop: Crop | undefined;
    cropMode: boolean;
    stamps: TextItem[];
    onCrop: (a: { x: number; y: number }, b: { x: number; y: number }) => void;
    fields: FormField[];
    formValues: Record<string, FormValue>;
    matches: FindMatch[];
    activeMatch: FindMatch | undefined;
    onFormChange: (name: string, value: FormValue) => void;
    onMarkRun: (run: TextRun) => void;
    pen?: { color: string; width: number; onStroke: (stroke: [number, number][]) => void };
    onEditRun: (run: TextRun) => void;
    onSelect: (ids: string[], additive?: boolean) => void;
    onToggle: (id: string) => void;
    onMove: (ids: string[], dx: number, dy: number) => void;
    onResize: (id: string, box: PlacedBox) => void;
    onUpdateText: (item: TextItem, patch: Partial<TextItem>) => void;
    onRemove: (ids: string[]) => void;
    onEdit: (id: string) => void;
    onEndEdit: () => void;
    onAddTextAt: (point: { x: number; y: number }) => void;
    onMenu: (target: MenuTarget) => void;
}

const areaStyle = (page: PageInfo, a: { x: number; y: number; width: number; height: number }) => ({
    left: `${(a.x / page.width) * 100}%`,
    top: `${(a.y / page.height) * 100}%`,
    width: `${(a.width / page.width) * 100}%`,
    height: `${(a.height / page.height) * 100}%`,
});

interface Marquee {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    additive: boolean;
}

export function PdfViewer(props: PdfViewerProps) {
    const { source, pageRef, page, rotation, zoom, items, selectedIds, editingId, runs, textMode, markup, pen } = props;
    const layer = useRef<HTMLDivElement>(null);
    const [marquee, setMarquee] = useState<Marquee | null>(null);
    const onPage = items.filter((item) => item.pageIndex === pageRef.key);

    const pointOf = (e: { clientX: number; clientY: number }) => {
        const rect = layer.current!.getBoundingClientRect();
        return {
            x: ((e.clientX - rect.left) / rect.width) * page.width,
            y: ((e.clientY - rect.top) / rect.height) * page.height,
        };
    };

    /** Dragging moves every selected box; resizing a text box changes its font size instead of stretching it. */
    const change = (item: EditItem, box: PlacedBox) => {
        const resized = box.width !== item.box.width || box.height !== item.box.height;
        if (!resized) {
            const group = selectedIds.includes(item.id) ? selectedIds : [item.id];
            return props.onMove(group, box.x - item.box.x, box.y - item.box.y);
        }
        if (item.kind !== 'text') return props.onResize(item.id, keepOnPage(page, box));
        const lines = item.text.split('\n').length;
        props.onUpdateText(item, {
            size: Math.min(MAX_SIZE, Math.max(MIN_SIZE, box.height / (lines * lineHeightOf(item)))),
        });
    };

    const down = (e: PointerEvent<HTMLDivElement>) => {
        if (e.target !== e.currentTarget || e.button !== 0 || pen) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const { x, y } = pointOf(e);
        const additive = e.shiftKey || e.metaKey || e.ctrlKey;
        if (!additive) props.onSelect([]);
        setMarquee({ x0: x, y0: y, x1: x, y1: y, additive });
    };
    const drag = (e: PointerEvent) => {
        if (marquee) setMarquee({ ...marquee, ...{ x1: pointOf(e).x, y1: pointOf(e).y } });
    };
    const up = () => {
        if (!marquee) return;
        const left = Math.min(marquee.x0, marquee.x1);
        const right = Math.max(marquee.x0, marquee.x1);
        const top = Math.min(marquee.y0, marquee.y1);
        const bottom = Math.max(marquee.y0, marquee.y1);
        const hit = onPage.filter(
            ({ box }) => box.x < right && box.x + box.width > left && box.y < bottom && box.y + box.height > top,
        );
        props.onSelect(
            hit.map((item) => item.id),
            marquee.additive,
        );
        setMarquee(null);
    };

    // Keyboard focus follows the page, so shortcuts work right after a click on empty space.
    useEffect(() => {
        layer.current?.focus({ preventScroll: true });
    }, [pageRef.key]);

    return (
        <div
            data-page-stage
            className="relative mx-auto theme-fixed bg-white shadow-medium"
            style={{
                width: `${zoom * 100}%`,
                maxWidth: page.width * 1.5 * zoom,
                aspectRatio: `${page.width} / ${page.height}`,
            }}
        >
            {!pageRef.blank && (
                <PageCanvas
                    key={pageRef.key}
                    doc={source.doc}
                    pageIndex={pageRef.index}
                    rotation={rotation}
                    className="absolute inset-0"
                />
            )}
            {/* Containing block for cqw units: text scales with the page at any zoom. */}
            <div
                ref={layer}
                tabIndex={-1}
                className="absolute inset-0 outline-none [container-type:inline-size]"
                onPointerDown={down}
                onPointerMove={drag}
                onPointerUp={up}
                onPointerCancel={() => setMarquee(null)}
                onDoubleClick={(e) => {
                    if (e.target === e.currentTarget && !pen) props.onAddTextAt(pointOf(e));
                }}
                onContextMenu={(e) => {
                    e.preventDefault();
                    props.onMenu({ id: null, clientX: e.clientX, clientY: e.clientY, ...pointOf(e) });
                }}
            >
                {onPage.map((item) =>
                    item.kind === 'text' && item.cover ? (
                        <div
                            key={`cover-${item.id}`}
                            aria-hidden="true"
                            className="pointer-events-none absolute"
                            style={{ ...areaStyle(page, item.cover), backgroundColor: item.cover.fill }}
                        />
                    ) : null,
                )}
                {(textMode || markup) &&
                    runs
                        ?.filter((run) => !items.some((item) => item.kind === 'text' && item.source === run.id))
                        .map((run) => (
                            <button
                                key={run.id}
                                type="button"
                                aria-label={`${markup ? 'Mark' : 'Edit'} text: ${run.text}`}
                                className="absolute cursor-text rounded-sm outline-1 outline-primary/40 hover:bg-primary/10 hover:outline focus-visible:outline-2"
                                style={areaStyle(page, runArea(run))}
                                onClick={() => (markup ? props.onMarkRun(run) : props.onEditRun(run))}
                            />
                        ))}
                <FormLayer page={page} fields={props.fields} values={props.formValues} onChange={props.onFormChange} />
                {props.matches
                    .filter((m) => m.pageKey === pageRef.key)
                    .map((m) => (
                        <div
                            key={`${m.x}:${m.y}`}
                            aria-hidden="true"
                            className={`pointer-events-none absolute rounded-sm ${m === props.activeMatch ? 'bg-orange-400/60 outline-2 outline-orange-500' : 'bg-yellow-300/60'}`}
                            style={areaStyle(page, m)}
                        />
                    ))}
                {onPage.map((item) => (
                    <BoxOverlay
                        key={item.id}
                        page={page}
                        box={item.box}
                        label={LABELS[item.kind]}
                        selected={selectedIds.includes(item.id)}
                        minSize={MIN_BOX}
                        keepAspect={item.kind === 'text' || item.kind === 'image'}
                        onChange={(box) => change(item, box)}
                        onSelect={(additive) => {
                            if (additive) props.onToggle(item.id);
                            else if (!selectedIds.includes(item.id)) props.onSelect([item.id]);
                        }}
                        onDeselect={() => props.onSelect([])}
                        onRemove={() => props.onRemove(selectedIds.includes(item.id) ? selectedIds : [item.id])}
                        onActivate={item.kind === 'text' ? () => props.onEdit(item.id) : undefined}
                        onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            props.onMenu({ id: item.id, clientX: e.clientX, clientY: e.clientY, ...pointOf(e) });
                        }}
                    >
                        {item.kind === 'text' && (
                            <TextBody
                                item={item}
                                page={page}
                                editing={editingId === item.id}
                                onChange={(text) => props.onUpdateText(item, { text })}
                                onEnd={props.onEndEdit}
                            />
                        )}
                        {item.kind === 'shape' && (
                            <div
                                className="pointer-events-none h-full w-full"
                                style={{
                                    backgroundColor: item.fill,
                                    mixBlendMode: item.multiply ? 'multiply' : undefined,
                                }}
                            />
                        )}
                        {item.kind === 'ink' && (
                            <svg
                                viewBox={`0 0 ${item.w0} ${item.h0}`}
                                preserveAspectRatio="none"
                                aria-hidden="true"
                                className="pointer-events-none h-full w-full overflow-visible"
                            >
                                <polyline
                                    points={item.points.map((p) => p.join(',')).join(' ')}
                                    fill="none"
                                    stroke={item.color}
                                    strokeWidth={item.width}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        )}
                        {item.kind === 'figure' && <FigureBody item={item} />}
                        {item.kind === 'link' && (
                            <div className="pointer-events-none flex h-full w-full items-center justify-center rounded-sm border border-dashed border-primary bg-primary/10 text-primary">
                                <LinkSimple className="size-4" weight="bold" />
                            </div>
                        )}
                        {item.kind === 'note' && (
                            <div className="pointer-events-none flex h-full w-full items-center justify-center rounded-sm border border-amber-700 bg-amber-300 text-amber-900">
                                <ChatCircleText className="size-4/5" weight="fill" />
                            </div>
                        )}
                        {item.kind === 'image' && (
                            <Image
                                src={item.dataUrl}
                                alt=""
                                width={item.imageWidth}
                                height={item.imageHeight}
                                unoptimized
                                draggable={false}
                                className="pointer-events-none h-full w-full"
                            />
                        )}
                    </BoxOverlay>
                ))}
                {marquee && (
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute border border-primary bg-primary/10"
                        style={areaStyle(page, {
                            x: Math.min(marquee.x0, marquee.x1),
                            y: Math.min(marquee.y0, marquee.y1),
                            width: Math.abs(marquee.x1 - marquee.x0),
                            height: Math.abs(marquee.y1 - marquee.y0),
                        })}
                    />
                )}
                {props.stamps.map((s) => (
                    <div
                        key={s.id}
                        aria-hidden="true"
                        className="pointer-events-none absolute whitespace-pre"
                        style={{
                            ...areaStyle(page, s.box),
                            color: s.color,
                            opacity: s.opacity,
                            fontFamily: fontStack(s.family),
                            fontSize: `${(s.size / page.width) * 100}cqw`,
                            lineHeight: LINE_HEIGHT,
                            transform: `rotate(${s.box.rotation}deg)`,
                        }}
                    >
                        {s.text}
                    </div>
                ))}
                {props.crop && <CropShade page={page} crop={props.crop} />}
                {props.cropMode && <CropLayer page={page} onCrop={props.onCrop} />}
                {pen && <DrawLayer page={page} {...pen} />}
            </div>
        </div>
    );
}

/** The text as drawn, or a field to type in while it is being edited. */
function TextBody({
    item,
    page,
    editing,
    onChange,
    onEnd,
}: {
    item: TextItem;
    page: PageInfo;
    editing: boolean;
    onChange: (text: string) => void;
    onEnd: () => void;
}) {
    const style = {
        color: item.color,
        fontFamily: fontStack(item.family),
        textDecoration: decorationOf(item),
        fontWeight: item.bold ? 700 : 400,
        fontStyle: item.italic ? 'italic' : 'normal',
        fontSize: `${(glyphSize(item) / page.width) * 100}cqw`,
        lineHeight: `${(lineHeightOf(item) * item.size) / glyphSize(item)}`,
        letterSpacing: item.letterSpacing ? `${(item.letterSpacing / page.width) * 100}cqw` : undefined,
        textAlign: item.align ?? 'left',
        backgroundColor: item.highlight,
        opacity: item.opacity,
        position: 'relative',
        top: item.script ? `${((scriptShift(item) * item.size) / item.box.height) * 100}%` : undefined,
    } as const;

    if (!editing) {
        return (
            <div className="pointer-events-none h-full w-full whitespace-pre" style={style}>
                {item.text}
            </div>
        );
    }
    return (
        <textarea
            data-inline-text
            autoFocus
            wrap="off"
            aria-label="Text"
            value={item.text}
            className="m-0 block h-full w-full cursor-text resize-none overflow-hidden whitespace-pre border-0 bg-transparent p-0 outline-none"
            style={style}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onEnd}
            onPointerDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
                const mod = e.metaKey || e.ctrlKey;
                // Undo and redo belong to the document, not the field, so they bubble up.
                if (!(mod && ['z', 'y'].includes(e.key.toLowerCase())) && !textShortcut(e)) e.stopPropagation();
                if (e.key === 'Escape') onEnd();
            }}
        />
    );
}

const FIGURE_PAD = 8;

/** The outline as drawn. The box is padded so a thick stroke or an arrowhead is not clipped. */
function FigureBody({ item }: { item: FigureItem }) {
    const { width: w, height: h } = item.box;
    const [x1, y1, x2, y2] = item.flip ? [0, h, w, 0] : [0, 0, w, h];
    const head = arrowHead(x1, y1, x2, y2, item.width);
    return (
        <svg
            viewBox={`${-FIGURE_PAD} ${-FIGURE_PAD} ${w + FIGURE_PAD * 2} ${h + FIGURE_PAD * 2}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute overflow-visible"
            style={{
                left: `${(-FIGURE_PAD / w) * 100}%`,
                top: `${(-FIGURE_PAD / h) * 100}%`,
                width: `${((w + FIGURE_PAD * 2) / w) * 100}%`,
                height: `${((h + FIGURE_PAD * 2) / h) * 100}%`,
            }}
        >
            <g fill="none" stroke={item.color} strokeWidth={item.width} strokeLinecap="round" strokeLinejoin="round">
                {item.figure === 'rect' && <rect x={0} y={0} width={w} height={h} />}
                {item.figure === 'ellipse' && <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} />}
                {(item.figure === 'line' || item.figure === 'arrow') && <line x1={x1} y1={y1} x2={x2} y2={y2} />}
                {item.figure === 'underline' && <line x1={0} y1={h - item.width} x2={w} y2={h - item.width} />}
                {item.figure === 'strikeout' && <line x1={0} y1={h / 2} x2={w} y2={h / 2} />}
                {item.figure === 'arrow' && <polyline points={head.map((p) => p.join(',')).join(' ')} />}
            </g>
        </svg>
    );
}
