'use client';

import { useState, useEffect, useCallback } from 'react';
import { CropRect } from '../types';

// ============================================================================
// Crop Overlay - The interactive crop rectangle on top of the canvas
// ============================================================================
interface CropOverlayProps {
    containerWidth: number;
    containerHeight: number;
    pdfWidth: number;
    pdfHeight: number;
    cropRect: CropRect;
    onCropChange: (rect: CropRect) => void;
}

export function CropOverlay({
    containerWidth,
    containerHeight,
    pdfWidth,
    pdfHeight,
    cropRect,
    onCropChange,
}: CropOverlayProps) {
    const [dragState, setDragState] = useState<{
        type: 'move' | 'resize';
        handlePos?: string;
        startX: number;
        startY: number;
        startRect: CropRect;
    } | null>(null);

    // Scale factors: PDF points to screen pixels
    const scaleX = containerWidth / pdfWidth;
    const scaleY = containerHeight / pdfHeight;

    // Convert crop rect from PDF points to screen pixels
    const screenX = cropRect.x * scaleX;
    const screenY = cropRect.y * scaleY;
    const screenW = cropRect.width * scaleX;
    const screenH = cropRect.height * scaleY;

    const handlePointerDown = useCallback(
        (e: React.PointerEvent, type: 'move' | 'resize', handlePos?: string) => {
            e.preventDefault();
            e.stopPropagation();
            setDragState({
                type,
                handlePos,
                startX: e.clientX,
                startY: e.clientY,
                startRect: { ...cropRect },
            });
        },
        [cropRect],
    );

    useEffect(() => {
        if (!dragState) return;

        const handlePointerMove = (e: PointerEvent) => {
            const dx = (e.clientX - dragState.startX) / scaleX;
            const dy = (e.clientY - dragState.startY) / scaleY;
            const sr = dragState.startRect;

            if (dragState.type === 'move') {
                const newX = Math.max(0, Math.min(pdfWidth - sr.width, sr.x + dx));
                const newY = Math.max(0, Math.min(pdfHeight - sr.height, sr.y + dy));
                onCropChange({ ...sr, x: newX, y: newY });
            } else if (dragState.type === 'resize' && dragState.handlePos) {
                let newX = sr.x;
                let newY = sr.y;
                let newW = sr.width;
                let newH = sr.height;

                const pos = dragState.handlePos;

                if (pos.includes('w')) {
                    newX = Math.max(0, Math.min(sr.x + sr.width - 20, sr.x + dx));
                    newW = sr.width - (newX - sr.x);
                }
                if (pos.includes('e')) {
                    newW = Math.max(20, Math.min(pdfWidth - sr.x, sr.width + dx));
                }
                if (pos.includes('n')) {
                    newY = Math.max(0, Math.min(sr.y + sr.height - 20, sr.y + dy));
                    newH = sr.height - (newY - sr.y);
                }
                if (pos.includes('s')) {
                    newH = Math.max(20, Math.min(pdfHeight - sr.y, sr.height + dy));
                }

                onCropChange({ x: newX, y: newY, width: newW, height: newH });
            }
        };

        const handlePointerUp = () => {
            setDragState(null);
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('pointercancel', handlePointerUp);

        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
            window.removeEventListener('pointercancel', handlePointerUp);
        };
    }, [dragState, scaleX, scaleY, pdfWidth, pdfHeight, onCropChange]);

    // Arrow keys move the selection; with Shift they resize it.
    const handleKeyDown = (e: React.KeyboardEvent) => {
        const step = e.altKey ? 1 : 5;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        if (dx === 0 && dy === 0) return;
        e.preventDefault();
        const { x, y, width, height } = cropRect;
        onCropChange(
            e.shiftKey
                ? {
                      x,
                      y,
                      width: Math.max(Math.min(20, width), Math.min(pdfWidth - x, width + dx)),
                      height: Math.max(Math.min(20, height), Math.min(pdfHeight - y, height + dy)),
                  }
                : {
                      x: Math.max(0, Math.min(pdfWidth - width, x + dx)),
                      y: Math.max(0, Math.min(pdfHeight - height, y + dy)),
                      width,
                      height,
                  },
        );
    };

    const handles = ['nw', 'ne', 'sw', 'se', 'n', 's', 'w', 'e'];

    const getHandleStyle = (pos: string): React.CSSProperties => {
        const size = 10;
        const offset = -size / 2;
        const style: React.CSSProperties = {
            position: 'absolute',
            width: size,
            height: size,
            backgroundColor: '#0278B8',
            border: '2px solid white',
            borderRadius: 2,
            zIndex: 30,
        };

        if (pos.includes('n')) style.top = offset;
        if (pos.includes('s')) style.bottom = offset;
        if (pos.includes('w')) style.left = offset;
        if (pos.includes('e')) style.right = offset;

        // Center handles on edges
        if (pos === 'n' || pos === 's') {
            style.left = '50%';
            style.transform = 'translateX(-50%)';
        }
        if (pos === 'w' || pos === 'e') {
            style.top = '50%';
            style.transform = 'translateY(-50%)';
        }

        // Cursors
        const cursors: Record<string, string> = {
            nw: 'nw-resize',
            ne: 'ne-resize',
            sw: 'sw-resize',
            se: 'se-resize',
            n: 'n-resize',
            s: 's-resize',
            w: 'w-resize',
            e: 'e-resize',
        };
        style.cursor = cursors[pos] || 'pointer';

        return style;
    };

    return (
        <div className="absolute inset-0 z-20" style={{ pointerEvents: 'none' }}>
            {/* Dimmed areas */}
            <div className="absolute bg-black/40" style={{ top: 0, left: 0, right: 0, height: screenY }} />
            <div className="absolute bg-black/40" style={{ top: screenY + screenH, left: 0, right: 0, bottom: 0 }} />
            <div className="absolute bg-black/40" style={{ top: screenY, left: 0, width: screenX, height: screenH }} />
            <div
                className="absolute bg-black/40"
                style={{
                    top: screenY,
                    left: screenX + screenW,
                    right: 0,
                    height: screenH,
                }}
            />

            {/* Crop selection */}
            <div
                className="absolute border-2 border-primary"
                style={{
                    left: screenX,
                    top: screenY,
                    width: screenW,
                    height: screenH,
                    cursor: 'move',
                    pointerEvents: 'auto',
                    touchAction: 'none',
                }}
                role="group"
                tabIndex={0}
                aria-label="Crop area. Arrow keys move it, Shift plus arrow keys resize it."
                onKeyDown={handleKeyDown}
                onPointerDown={(e) => handlePointerDown(e, 'move')}
            >
                {/* Dashed grid lines (rule of thirds) */}
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-1/3 left-0 right-0 border-t border-dashed border-primary-300/60" />
                    <div className="absolute top-2/3 left-0 right-0 border-t border-dashed border-primary-300/60" />
                    <div className="absolute left-1/3 top-0 bottom-0 border-l border-dashed border-primary-300/60" />
                    <div className="absolute left-2/3 top-0 bottom-0 border-l border-dashed border-primary-300/60" />
                </div>

                {/* Resize handles */}
                {handles.map((pos) => (
                    <div
                        key={pos}
                        style={{ ...getHandleStyle(pos), pointerEvents: 'auto', touchAction: 'none' }}
                        onPointerDown={(e) => handlePointerDown(e, 'resize', pos)}
                    />
                ))}
            </div>
        </div>
    );
}
