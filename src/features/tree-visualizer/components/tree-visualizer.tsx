'use client';

import { useRef, useEffect, useState, useId, type ReactNode } from 'react';
import { useTreeVisualizer } from '../hooks/use-tree-visualizer';
import { Choices, ErrorSlip } from '@/components/tools/spread';
import {
    CornersOut,
    MagnifyingGlassMinus,
    MagnifyingGlassPlus,
    Pause,
    Play,
    SkipBack,
    SkipForward,
} from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { layoutTree } from '../lib/tree-utils';
import { TreeNode } from '../types';
import { Slider } from '@/components/ui/slider';

const TRAVERSALS = [
    { type: 'preorder', label: 'Pre-order' },
    { type: 'inorder', label: 'In-order' },
    { type: 'postorder', label: 'Post-order' },
    { type: 'level-order', label: 'Level-order' },
] as const;
const ICON_BUTTON =
    'flex size-11 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-washi-deep disabled:cursor-default disabled:opacity-40';
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 12;
const clampZoom = (scale: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale));
// Large canvases fail to encode in some browsers.
const MAX_PNG_SIDE = 8192;

function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}

export function TreeSVG({
    root,
    currentStep,
}: {
    root: TreeNode;
    currentStep?: { visitedIds: string[]; currentId: string | null };
}) {
    const visitedIds = new Set(currentStep?.visitedIds);
    const currentId = currentStep?.currentId ?? null;
    // Sets each node's position, so it must run before the nodes are drawn.
    const { width, height } = layoutTree(root);

    const edges: ReactNode[] = [];
    const nodes: ReactNode[] = [];

    // Helper to generate SVG elements recursively
    const renderTree = (node: TreeNode, parentX?: number, parentY?: number) => {
        if (parentX !== undefined && parentY !== undefined) {
            edges.push(
                <line
                    key={`edge-${node.id}`}
                    x1={parentX}
                    y1={parentY}
                    x2={node.x}
                    y2={node.y}
                    stroke={visitedIds.has(node.id) ? '#bae6fd' : '#e2e8f0'} // primary-200 or gray-200
                    strokeWidth="3"
                    className="transition-colors duration-300"
                />,
            );
        }

        const isCurrent = node.id === currentId;
        const isVisited = visitedIds.has(node.id);

        let fillColor = '#ffffff';
        let strokeColor = '#94a3b8'; // gray-400
        let textColor = '#334155'; // gray-700

        if (isCurrent) {
            fillColor = '#0ea5e9'; // primary-500
            strokeColor = '#0ea5e9';
            textColor = '#ffffff';
        } else if (isVisited) {
            fillColor = '#e0f2fe'; // primary-100
            strokeColor = '#38bdf8'; // primary-400
            textColor = '#0369a1'; // primary-700
        }

        nodes.push(
            <g
                key={`node-${node.id}`}
                className="transition duration-300 cursor-help"
                transform={`translate(${node.x}, ${node.y})`}
            >
                <title>
                    {`Value: ${node.val}
Depth: ${node.depth ?? 0}
Height: ${node.height ?? 0}
Balance Factor: ${node.balanceFactor ?? 0}`}
                </title>
                <circle
                    r="18"
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={isCurrent ? '3' : '2'}
                    className="transition-[fill,stroke,stroke-width] duration-300 hover:stroke-primary-400 hover:stroke-[4px]"
                />
                <text
                    textAnchor="middle"
                    dy=".3em"
                    fill={textColor}
                    fontFamily="monospace"
                    fontSize={Math.min(14, 56 / String(node.val).length)}
                    fontWeight={600}
                    className="pointer-events-none transition-colors duration-300"
                >
                    {node.val}
                </text>
            </g>,
        );

        if (node.left) renderTree(node.left, node.x, node.y);
        if (node.right) renderTree(node.right, node.x, node.y);
    };

    renderTree(root);

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Binary tree diagram"
            // Small trees keep their natural size, large ones shrink to fit.
            style={{ maxWidth: width, maxHeight: height }}
            className="w-full h-full overflow-visible"
        >
            {edges}
            {nodes}
        </svg>
    );
}

export function TreeVisualizer() {
    const {
        state,
        handleArrayInput,
        generateRandom,
        playTraversal,
        togglePlay,
        setSpeed,
        step,
        invertCurrentTree,
        setMode,
        playBSTInsert,
        playBSTSearch,
    } = useTreeVisualizer();

    const svgWrapperRef = useRef<HTMLDivElement>(null);
    const [copied, setCopied] = useState(false);
    const choiceName = useId();
    const [bstInputVal, setBstInputVal] = useState<string>('');

    // Zoom and Pan State
    const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
    const [isDragging, setIsDragging] = useState(false);
    const dragStart = useRef({ x: 0, y: 0 });

    const handleResetView = () => setTransform({ x: 0, y: 0, scale: 1 });
    const handleZoom = (factor: number) => setTransform((p) => ({ ...p, scale: clampZoom(p.scale * factor) }));

    useEffect(() => {
        const el = svgWrapperRef.current;
        if (!el) return;
        const handleNativeWheel = (e: WheelEvent) => {
            e.preventDefault();
            const factor = Math.exp(-e.deltaY * 0.0015);
            setTransform((prev) => ({ ...prev, scale: clampZoom(prev.scale * factor) }));
        };
        el.addEventListener('wheel', handleNativeWheel, { passive: false });
        return () => el.removeEventListener('wheel', handleNativeWheel);
    }, []);

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.target instanceof Element && e.target.closest('button')) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setIsDragging(true);
        dragStart.current = { x: e.clientX - transform.x, y: e.clientY - transform.y };
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (!isDragging) return;
        const x = e.clientX - dragStart.current.x;
        const y = e.clientY - dragStart.current.y;
        setTransform((prev) => ({ ...prev, x, y }));
    };

    const stopDragging = () => setIsDragging(false);

    const runBST = (operation: (value: number) => void) => {
        const value = Number(bstInputVal);
        if (!bstInputVal.trim() || !Number.isFinite(value)) {
            toast.error('Enter a number first');
            return;
        }
        operation(value);
        setBstInputVal('');
    };

    // A standalone copy of the drawing at its natural size.
    const exportSvg = () => {
        const svg = svgWrapperRef.current?.querySelector('svg[viewBox][role="img"]');
        if (!(svg instanceof SVGSVGElement)) {
            toast.error('There is no tree to export');
            return null;
        }
        const { width, height } = svg.viewBox.baseVal;
        const clone = svg.cloneNode(true);
        if (!(clone instanceof SVGSVGElement)) return null;
        clone.setAttribute('width', String(width));
        clone.setAttribute('height', String(height));
        clone.removeAttribute('style');
        clone.removeAttribute('class');
        const source = new XMLSerializer().serializeToString(clone);
        return { blob: new Blob([source], { type: 'image/svg+xml;charset=utf-8' }), width, height };
    };

    const handleDownloadSVG = () => {
        const exported = exportSvg();
        if (exported) downloadBlob(exported.blob, 'tree.svg');
    };

    const handleDownloadPNG = () => {
        const exported = exportSvg();
        if (!exported) return;
        const { blob, width, height } = exported;
        const url = URL.createObjectURL(blob);
        const img = new window.Image();
        const fail = () => toast.error('Could not create the PNG');

        img.onload = () => {
            URL.revokeObjectURL(url);
            const scale = Math.min(2, MAX_PNG_SIDE / Math.max(width, height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(width * scale);
            canvas.height = Math.ceil(height * scale);
            const ctx = canvas.getContext('2d');
            if (!ctx) return fail();
            ctx.fillStyle = '#f8fafc'; // bg-slate-50
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((png) => (png ? downloadBlob(png, 'tree.png') : fail()), 'image/png');
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            fail();
        };
        img.src = url;
    };

    const currentStep = state.traversalSteps[state.currentStepIndex];

    const copyOutput = async () => {
        if (!currentStep) return;
        try {
            await navigator.clipboard.writeText(`[${currentStep.outputVals.join(', ')}]`);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    return (
        <div className="-m-4 sm:-m-7">
            <div className="spread-bar">
                <Choices
                    legend="Input"
                    name={choiceName}
                    value={state.mode}
                    options={[
                        { value: 'array', label: 'Level-order array' },
                        { value: 'bst', label: 'Binary search tree' },
                    ]}
                    onChange={setMode}
                />
                <button type="button" onClick={generateRandom} className="link-action">
                    Random tree
                </button>
                <button
                    type="button"
                    onClick={invertCurrentTree}
                    className="link-action disabled:cursor-default disabled:opacity-50"
                    disabled={state.mode === 'bst'}
                    title={state.mode === 'bst' ? 'An inverted tree is no longer a search tree' : undefined}
                >
                    Invert tree
                </button>
            </div>

            <div className="space-y-2 px-4 py-4 sm:px-7">
                {state.mode === 'array' ? (
                    <>
                        <label htmlFor="tree-array" className="block text-ink">
                            Tree array representation (level-order)
                        </label>
                        <input
                            id="tree-array"
                            type="text"
                            aria-invalid={state.error !== null}
                            value={state.arrayInput}
                            onChange={(e) => handleArrayInput(e.target.value)}
                            placeholder="e.g. [1, 2, 3, null, 5]"
                            className={cn('field font-mono', state.error && 'border-error-500')}
                        />
                        <p className="text-gray-600">Comma-separated values, LeetCode style</p>
                    </>
                ) : (
                    <>
                        <label htmlFor="tree-bst-value" className="block text-ink">
                            Value to insert or search for
                        </label>
                        <div className="flex flex-wrap items-center gap-3">
                            <input
                                id="tree-bst-value"
                                type="number"
                                value={bstInputVal}
                                onChange={(e) => setBstInputVal(e.target.value)}
                                placeholder="Enter a number"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') runBST(playBSTInsert);
                                }}
                                className="field min-w-0 flex-1 font-mono"
                            />
                            <button type="button" className="btn-primary" onClick={() => runBST(playBSTInsert)}>
                                Insert
                            </button>
                            <button type="button" className="btn-secondary" onClick={() => runBST(playBSTSearch)}>
                                Search
                            </button>
                        </div>
                        <p className="text-gray-600">
                            Current values are reinserted as a search tree; duplicates are dropped
                        </p>
                    </>
                )}
                {state.error && <ErrorSlip>{state.error}</ErrorSlip>}
            </div>

            <div
                ref={svgWrapperRef}
                className={cn(
                    'paper-grid relative flex h-[500px] min-h-[400px] w-full touch-pan-y items-center justify-center overflow-hidden p-4',
                    isDragging ? 'cursor-grabbing' : 'cursor-grab',
                )}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={stopDragging}
                onPointerCancel={stopDragging}
            >
                <div className="absolute top-3 right-3 z-10 flex bg-surface shadow-[0_6px_16px_var(--color-shade)]">
                    <button
                        type="button"
                        data-idle=""
                        className={ICON_BUTTON}
                        onClick={() => handleZoom(1.25)}
                        title="Zoom in"
                        aria-label="Zoom in"
                    >
                        <MagnifyingGlassPlus weight="bold" className="size-4" />
                    </button>
                    <button
                        type="button"
                        data-idle=""
                        className={ICON_BUTTON}
                        onClick={handleResetView}
                        title="Reset view"
                        aria-label="Reset view"
                    >
                        <CornersOut weight="bold" className="size-4" />
                    </button>
                    <button
                        type="button"
                        data-idle=""
                        className={ICON_BUTTON}
                        onClick={() => handleZoom(0.8)}
                        title="Zoom out"
                        aria-label="Zoom out"
                    >
                        <MagnifyingGlassMinus weight="bold" className="size-4" />
                    </button>
                </div>

                <div
                    style={{
                        transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
                        transformOrigin: 'center',
                        transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                    }}
                    className="flex h-full w-full items-center justify-center"
                >
                    {state.root ? (
                        <TreeSVG root={state.root} currentStep={currentStep} />
                    ) : (
                        <p className="text-gray-600">Empty tree</p>
                    )}
                </div>
            </div>

            <div className="space-y-4 px-4 py-4 sm:px-7">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                    <h2 className="text-lg font-semibold text-ink">Traverse</h2>
                    {TRAVERSALS.map((traversal) => (
                        <button
                            key={traversal.type}
                            type="button"
                            aria-pressed={state.traversalType === traversal.type}
                            onClick={() => playTraversal(traversal.type)}
                            className={cn(
                                'min-h-11 cursor-pointer border-b-2',
                                state.traversalType === traversal.type && state.traversalSteps.length > 0
                                    ? 'border-ink font-semibold text-ink'
                                    : 'border-transparent text-gray-600',
                            )}
                        >
                            {traversal.label}
                        </button>
                    ))}
                    <span className="flex-1" />
                    <button type="button" onClick={handleDownloadSVG} className="link-action">
                        Download SVG
                    </button>
                    <button type="button" onClick={handleDownloadPNG} className="link-action">
                        Download PNG
                    </button>
                </div>

                {state.traversalSteps.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => step(-1)}
                                aria-label="Previous step"
                                className={ICON_BUTTON}
                                disabled={state.currentStepIndex === 0}
                            >
                                <SkipBack weight="bold" className="size-4" />
                            </button>
                            <button
                                type="button"
                                onClick={togglePlay}
                                aria-label={state.isPlaying ? 'Pause' : 'Play'}
                                className={ICON_BUTTON}
                            >
                                {state.isPlaying ? (
                                    <Pause weight="bold" className="size-4" />
                                ) : (
                                    <Play weight="bold" className="size-4" />
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => step(1)}
                                aria-label="Next step"
                                className={ICON_BUTTON}
                                disabled={state.currentStepIndex >= state.traversalSteps.length - 1}
                            >
                                <SkipForward weight="bold" className="size-4" />
                            </button>
                        </div>
                        <div className="flex min-w-56 flex-1 items-center gap-3 text-gray-600">
                            <span>Fast</span>
                            <Slider
                                aria-label="Delay between steps in milliseconds"
                                min={200}
                                max={2000}
                                step={100}
                                value={[state.speed]}
                                onValueChange={([v]) => setSpeed(v)}
                                className="flex-1"
                            />
                            <span>Slow</span>
                        </div>
                    </div>
                )}

                {currentStep?.description && (
                    <p role="status" className="font-medium text-ink">
                        {currentStep.description}
                    </p>
                )}

                {!currentStep || currentStep.outputVals.length === 0 ? (
                    <p className="text-gray-600">Pick a traversal to watch the tree being visited</p>
                ) : (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <ol className="flex max-h-80 flex-wrap gap-x-3 gap-y-1 overflow-y-auto font-mono text-lg">
                            {currentStep.outputVals.map((val, idx) => (
                                <li
                                    key={`${idx}-${val}`}
                                    className={cn(
                                        'min-w-8 border-b-2 text-center',
                                        idx === currentStep.outputVals.length - 1 && currentStep.currentId
                                            ? 'border-brand font-semibold text-brand'
                                            : 'border-gray-300 text-ink',
                                    )}
                                >
                                    {val}
                                </li>
                            ))}
                        </ol>
                        {!['bst-insert', 'bst-search'].includes(state.traversalType) && (
                            <button type="button" data-idle="" onClick={copyOutput} className="link-action">
                                {copied ? 'Copied' : 'Copy array'}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
