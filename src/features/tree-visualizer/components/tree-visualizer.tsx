'use client';

import { useRef, useEffect, useState, type ReactNode } from 'react';
import { useTreeVisualizer } from '../hooks/use-tree-visualizer';
import { Button } from '@/components/ui/button';
import {
    ArrowsClockwise,
    Check,
    Copy,
    CornersOut,
    DownloadSimple,
    FlipHorizontal,
    Image as ImageIcon,
    MagnifyingGlass,
    MagnifyingGlassMinus,
    MagnifyingGlassPlus,
    Pause,
    Play,
    Plus,
    SkipBack,
    SkipForward,
} from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { layoutTree } from '../lib/tree-utils';
import { TreeNode } from '../types';
import { Slider } from '@/components/ui/slider';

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
        <div className="space-y-6 max-w-6xl mx-auto">
            {/* Mode Settings Tab */}
            <div className="flex justify-center">
                <div className="flex gap-1 rounded-full bg-washi-deep p-1">
                    <button
                        type="button"
                        aria-pressed={state.mode === 'array'}
                        className={cn(
                            'min-h-11 rounded-full px-4 font-semibold text-sm transition-colors',
                            state.mode === 'array' ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                        )}
                        onClick={() => setMode('array')}
                    >
                        Level-order array
                    </button>
                    <button
                        type="button"
                        aria-pressed={state.mode === 'bst'}
                        className={cn(
                            'min-h-11 rounded-full px-4 font-semibold text-sm transition-colors',
                            state.mode === 'bst' ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                        )}
                        onClick={() => setMode('bst')}
                    >
                        Binary search tree
                    </button>
                </div>
            </div>

            {/* Input Controls */}
            <div className="panel p-5 space-y-4">
                <div className="flex flex-col md:flex-row gap-4 items-end">
                    {state.mode === 'array' ? (
                        <div className="flex-1 space-y-2 w-full">
                            <label htmlFor="tree-array" className="text-sm font-semibold text-gray-700">
                                Tree array representation (level-order)
                            </label>
                            <input
                                id="tree-array"
                                type="text"
                                aria-invalid={state.error !== null}
                                value={state.arrayInput}
                                onChange={(e) => handleArrayInput(e.target.value)}
                                placeholder="e.g. [1, 2, 3, null, 5]"
                                className={cn('field font-mono text-sm', state.error && 'border-error-500')}
                            />
                            {state.error && (
                                <p role="alert" className="text-xs text-error-600 mt-1">
                                    {state.error}
                                </p>
                            )}
                            <p className="text-xs text-gray-500">Comma-separated values, LeetCode style</p>
                        </div>
                    ) : (
                        <div className="flex-1 space-y-2 w-full">
                            <label htmlFor="tree-bst-value" className="text-sm font-semibold text-gray-700">
                                Interactive BST tracer operations
                            </label>
                            <div className="flex flex-wrap gap-2">
                                <input
                                    id="tree-bst-value"
                                    type="number"
                                    value={bstInputVal}
                                    onChange={(e) => setBstInputVal(e.target.value)}
                                    placeholder="Enter a number..."
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') runBST(playBSTInsert);
                                    }}
                                    className="field min-w-0 flex-1 font-mono text-sm"
                                />
                                <Button className="gap-1.5" onClick={() => runBST(playBSTInsert)}>
                                    <Plus weight="bold" className="w-4 h-4" /> Insert
                                </Button>
                                <Button variant="outline" className="gap-1.5" onClick={() => runBST(playBSTSearch)}>
                                    <MagnifyingGlass weight="bold" className="w-4 h-4" /> Search
                                </Button>
                            </div>
                            {state.error && (
                                <p role="alert" className="text-xs text-error-600">
                                    {state.error}
                                </p>
                            )}
                            <p className="text-xs text-gray-500">
                                Current values are reinserted as a search tree; duplicates are dropped
                            </p>
                        </div>
                    )}

                    <div className="flex flex-col gap-2 min-w-[140px]">
                        <Button onClick={generateRandom} variant="outline" className="w-full shrink-0 gap-2">
                            <ArrowsClockwise weight="bold" className="w-4 h-4" />
                            Random tree
                        </Button>
                        <Button
                            onClick={invertCurrentTree}
                            variant="outline"
                            className="w-full shrink-0 gap-2"
                            disabled={state.mode === 'bst'}
                            title={state.mode === 'bst' ? 'An inverted tree is no longer a search tree' : undefined}
                        >
                            <FlipHorizontal weight="bold" className="w-4 h-4" />
                            Invert tree
                        </Button>
                    </div>
                </div>
            </div>

            {/* Tree Canvas */}
            <div className="panel overflow-hidden flex flex-col">
                <div className="bg-gray-50 border-b border-gray-200 px-4 py-3 flex justify-between items-center">
                    <h3 className="font-semibold text-gray-700">Visualization</h3>
                    <div className="flex gap-2">
                        <Button
                            onClick={handleDownloadSVG}
                            aria-label="Download SVG"
                            variant="ghost"
                            size="sm"
                            className="h-11 min-w-11 gap-1.5 text-gray-600"
                        >
                            <DownloadSimple weight="bold" className="w-4 h-4" />
                            <span className="hidden sm:inline">SVG</span>
                        </Button>
                        <Button
                            onClick={handleDownloadPNG}
                            aria-label="Download PNG"
                            variant="ghost"
                            size="sm"
                            className="h-11 min-w-11 gap-1.5 text-gray-600"
                        >
                            <ImageIcon weight="bold" className="w-4 h-4" />
                            <span className="hidden sm:inline">PNG</span>
                        </Button>
                    </div>
                </div>

                <div
                    ref={svgWrapperRef}
                    className={cn(
                        'w-full min-h-[400px] h-[500px] bg-washi relative overflow-hidden flex items-center justify-center p-4 touch-pan-y',
                        isDragging ? 'cursor-grabbing' : 'cursor-grab',
                    )}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={stopDragging}
                    onPointerCancel={stopDragging}
                >
                    <div className="absolute right-4 top-4 z-10 flex gap-2 panel p-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-11 w-11"
                            onClick={() => handleZoom(1.25)}
                            title="Zoom in"
                            aria-label="Zoom in"
                        >
                            <MagnifyingGlassPlus weight="bold" className="w-4 h-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-11 w-11"
                            onClick={handleResetView}
                            title="Reset view"
                            aria-label="Reset view"
                        >
                            <CornersOut weight="bold" className="w-4 h-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-11 w-11"
                            onClick={() => handleZoom(0.8)}
                            title="Zoom out"
                            aria-label="Zoom out"
                        >
                            <MagnifyingGlassMinus weight="bold" className="w-4 h-4" />
                        </Button>
                    </div>

                    <div
                        style={{
                            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
                            transformOrigin: 'center',
                            transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                        }}
                        className="w-full h-full flex items-center justify-center"
                    >
                        {state.root ? (
                            <TreeSVG root={state.root} currentStep={currentStep} />
                        ) : (
                            <div className="text-gray-400 font-medium">Empty tree</div>
                        )}
                    </div>
                </div>
            </div>

            {/* Traversal Controls */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Actions */}
                <div className="panel p-5 space-y-4 lg:col-span-1">
                    <h3 className="font-semibold text-ink text-sm ">Algorithms</h3>

                    <div className="grid grid-cols-2 gap-2">
                        <Button
                            variant={state.traversalType === 'preorder' ? 'default' : 'outline'}
                            onClick={() => playTraversal('preorder')}
                            className="w-full text-xs"
                        >
                            Pre-order
                        </Button>
                        <Button
                            variant={state.traversalType === 'inorder' ? 'default' : 'outline'}
                            onClick={() => playTraversal('inorder')}
                            className="w-full text-xs"
                        >
                            In-order
                        </Button>
                        <Button
                            variant={state.traversalType === 'postorder' ? 'default' : 'outline'}
                            onClick={() => playTraversal('postorder')}
                            className="w-full text-xs"
                        >
                            Post-order
                        </Button>
                        <Button
                            variant={state.traversalType === 'level-order' ? 'default' : 'outline'}
                            onClick={() => playTraversal('level-order')}
                            className="w-full text-xs"
                        >
                            Level-order
                        </Button>
                    </div>

                    {state.traversalSteps.length > 0 && (
                        <div className="pt-4 border-t border-gray-100 space-y-4 mt-2">
                            <div className="flex items-center justify-center gap-2">
                                <Button
                                    onClick={() => step(-1)}
                                    aria-label="Previous step"
                                    variant="outline"
                                    size="icon"
                                    disabled={state.currentStepIndex === 0}
                                >
                                    <SkipBack weight="bold" className="w-4 h-4" />
                                </Button>
                                <Button
                                    onClick={togglePlay}
                                    aria-label={state.isPlaying ? 'Pause' : 'Play'}
                                    size="icon"
                                >
                                    {state.isPlaying ? (
                                        <Pause weight="bold" className="w-4 h-4" />
                                    ) : (
                                        <Play weight="bold" className="w-4 h-4 ml-0.5" />
                                    )}
                                </Button>
                                <Button
                                    onClick={() => step(1)}
                                    aria-label="Next step"
                                    variant="outline"
                                    size="icon"
                                    disabled={state.currentStepIndex >= state.traversalSteps.length - 1}
                                >
                                    <SkipForward weight="bold" className="w-4 h-4" />
                                </Button>
                            </div>

                            <div className="space-y-1">
                                <div className="flex justify-between text-xs text-gray-500">
                                    <span>Fast</span>
                                    <span>Slow</span>
                                </div>
                                <Slider
                                    aria-label="Delay between steps in milliseconds"
                                    min={200}
                                    max={2000}
                                    step={100}
                                    value={[state.speed]}
                                    onValueChange={([v]) => setSpeed(v)}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Traversal Output display */}
                <div className="panel p-5 lg:col-span-2 flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-ink ">
                            {state.traversalSteps.length > 0 ? (
                                <span className="block first-letter:uppercase">
                                    {state.traversalType === 'bst-insert'
                                        ? 'BST insertion'
                                        : state.traversalType === 'bst-search'
                                          ? 'BST search'
                                          : `${state.traversalType} traversal`}
                                </span>
                            ) : (
                                'Output log'
                            )}
                        </h3>
                        {currentStep &&
                            currentStep.outputVals.length > 0 &&
                            !['bst-insert', 'bst-search'].includes(state.traversalType) && (
                                <button
                                    onClick={copyOutput}
                                    className="flex min-h-11 items-center gap-1.5 text-xs text-gray-600 hover:text-primary-600 transition-colors"
                                >
                                    {copied ? (
                                        <Check weight="bold" className="w-3.5 h-3.5 text-success-600" />
                                    ) : (
                                        <Copy weight="bold" className="w-3.5 h-3.5" />
                                    )}
                                    {copied ? 'Copied' : 'Copy array'}
                                </button>
                            )}
                    </div>

                    {currentStep?.description && (
                        <p role="status" className="mb-3 text-sm font-medium text-ink">
                            {currentStep.description}
                        </p>
                    )}

                    <div className="bg-washi border border-gray-200 rounded-xl p-4 max-h-80 flex-1 font-mono text-lg flex flex-wrap gap-2 items-start content-start overflow-y-auto">
                        {!currentStep || currentStep.outputVals.length === 0 ? (
                            <span className="text-gray-600 text-sm">Select an algorithm to start visualization</span>
                        ) : (
                            currentStep.outputVals.map((val, idx) => (
                                <span
                                    key={`${idx}-${val}`}
                                    className={cn(
                                        'px-2 py-1 rounded-xl border min-w-[2rem] text-center shadow-soft transition duration-300',
                                        idx === currentStep.outputVals.length - 1 && currentStep.currentId // if it's the very last appended and currently being processed
                                            ? 'bg-primary-500 text-white border-primary-600'
                                            : 'bg-surface text-gray-700 border-gray-200',
                                    )}
                                >
                                    {val}
                                </span>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
