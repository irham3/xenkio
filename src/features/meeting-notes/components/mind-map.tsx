'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { DownloadSimple, Minus, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { download } from '../lib/export';
import { LINE_HEIGHT, NODE_WIDTH, layoutMindMap, type MapNode } from '../lib/mind-map-layout';
import type { OutlineNode } from '../lib/notes';

// Fixed colours on a white sheet, so the saved image looks the same as the screen in either theme.
const BRANCHES = ['#0369a1', '#15803d', '#b45309', '#b91c1c', '#0f766e', '#4b5563'];
const INK = '#0a1a2a';
const MARGIN = 16;

const color = (node: MapNode) => (node.depth === 0 ? INK : BRANCHES[node.branch % BRANCHES.length]);

function link(node: MapNode): string {
    const parent = node.parent;
    if (!parent) return '';
    const from = { x: parent.x + NODE_WIDTH, y: parent.y + parent.height / 2 };
    const to = { x: node.x, y: node.y + node.height / 2 };
    const middle = (from.x + to.x) / 2;
    return `M${from.x} ${from.y}C${middle} ${from.y} ${middle} ${to.y} ${to.x} ${to.y}`;
}

/** Small enough to show the whole width on a phone. */
const MIN_ZOOM = 0.4;

interface MindMapProps {
    tree: OutlineNode;
    /** Jumps to the moment a note came from. */
    onSelect: (text: string) => void;
}

export function MindMap({ tree, onSelect }: MindMapProps) {
    const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
    const [zoom, setZoom] = useState(1);
    const svg = useRef<SVGSVGElement>(null);
    const { nodes, width, height } = useMemo(() => layoutMindMap(tree, collapsed), [tree, collapsed]);
    const full = { width: width + MARGIN * 2, height: height + MARGIN * 2 };

    /** Opens the map shrunk to the width of its box, as far as it stays readable. */
    const fit = useCallback((box: HTMLDivElement | null) => {
        const drawing = box?.querySelector('svg')?.viewBox.baseVal;
        if (box && drawing?.width) setZoom(Math.max(MIN_ZOOM, Math.min(1, box.clientWidth / drawing.width)));
    }, []);

    const activate = (node: MapNode) => {
        if (!node.hasChildren) return onSelect(node.text);
        setCollapsed((current) => {
            const next = new Set(current);
            if (!next.delete(node.id)) next.add(node.id);
            return next;
        });
    };

    const source = () => {
        const copy = svg.current!.cloneNode(true) as SVGSVGElement;
        copy.setAttribute('width', String(full.width));
        copy.setAttribute('height', String(full.height));
        return new XMLSerializer().serializeToString(copy);
    };

    const savePng = () => {
        const image = new Image();
        const url = URL.createObjectURL(new Blob([source()], { type: 'image/svg+xml' }));
        image.onload = () => {
            const canvas = document.createElement('canvas');
            // Browsers refuse very large canvases.
            const scale = Math.min(2, 8000 / Math.max(full.width, full.height));
            canvas.width = full.width * scale;
            canvas.height = full.height * scale;
            canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            canvas.toBlob((blob) => blob && download(blob, 'meeting-mind-map.png'));
        };
        image.src = url;
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 0.25))}>
                    <Minus className="size-4" weight="bold" />
                    <span className="sr-only">Zoom out</span>
                </Button>
                <span className="w-12 text-center text-sm tabular-nums text-gray-600">{Math.round(zoom * 100)}%</span>
                <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.min(2, z + 0.25))}>
                    <Plus className="size-4" weight="bold" />
                    <span className="sr-only">Zoom in</span>
                </Button>
                <div className="ml-auto flex gap-2">
                    <Button variant="outline" size="sm" onClick={savePng}>
                        <DownloadSimple className="mr-2 size-4" weight="bold" />
                        PNG
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                            download(new Blob([source()], { type: 'image/svg+xml' }), 'meeting-mind-map.svg')
                        }
                    >
                        <DownloadSimple className="mr-2 size-4" weight="bold" />
                        SVG
                    </Button>
                </div>
            </div>
            <div
                ref={fit}
                className="max-h-[34rem] overflow-auto rounded-xl border border-gray-300 bg-white dark:bg-[#141414]"
            >
                <svg
                    ref={svg}
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox={`${-MARGIN} ${-MARGIN} ${full.width} ${full.height}`}
                    width={full.width * zoom}
                    height={full.height * zoom}
                    fontFamily="system-ui, sans-serif"
                    fontSize="13"
                    role="group"
                    aria-label="Mind map of the meeting"
                    // Only the screen is darkened; the saved image keeps its white sheet.
                    className="dark:invert-[0.92] dark:hue-rotate-180"
                >
                    <rect x={-MARGIN} y={-MARGIN} width={full.width} height={full.height} fill="#ffffff" />
                    {nodes.map((node) => (
                        <path key={node.id} d={link(node)} fill="none" stroke={color(node)} strokeWidth="1.5" />
                    ))}
                    {nodes.map((node) => (
                        <g
                            key={node.id}
                            role="button"
                            tabIndex={0}
                            aria-expanded={node.hasChildren ? !node.collapsed : undefined}
                            className="cursor-pointer focus-visible:outline-2 focus-visible:outline-brand"
                            // A pointer click should not leave a focus ring behind.
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => activate(node)}
                            onKeyDown={(event) => {
                                if (event.key !== 'Enter' && event.key !== ' ') return;
                                event.preventDefault();
                                activate(node);
                            }}
                        >
                            <rect
                                x={node.x}
                                y={node.y}
                                width={NODE_WIDTH}
                                height={node.height}
                                rx="10"
                                fill={node.depth === 0 ? INK : '#ffffff'}
                                stroke={color(node)}
                                strokeWidth={node.depth <= 1 ? 2 : 1}
                            />
                            <text fill={node.depth === 0 ? '#ffffff' : INK} fontWeight={node.depth <= 1 ? 600 : 400}>
                                {node.lines.map((line, i) => (
                                    <tspan key={i} x={node.x + 12} y={node.y + 22 + i * LINE_HEIGHT}>
                                        {line}
                                    </tspan>
                                ))}
                            </text>
                            {node.collapsed && (
                                <circle
                                    cx={node.x + NODE_WIDTH}
                                    cy={node.y + node.height / 2}
                                    r="5"
                                    fill={color(node)}
                                />
                            )}
                        </g>
                    ))}
                </svg>
            </div>
            <p className="text-sm text-gray-600">
                Select a branch to fold it, or an end point to hear where it was said.
            </p>
        </div>
    );
}
