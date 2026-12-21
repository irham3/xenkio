'use client';

import { MagnifyingGlassPlus, MagnifyingGlassMinus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';

interface ZoomControlProps {
    zoom: number;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onFitZoom?: () => void;
}

export function ZoomControl({ zoom, onZoomIn, onZoomOut, onFitZoom }: ZoomControlProps) {
    return (
        <div className="flex items-center sm:absolute sm:left-4 sm:bottom-4 gap-2 bg-white/10 rounded-full px-3 py-1">
            <Button
                size="icon"
                variant="ghost"
                aria-label="Zoom out"
                className="h-6 w-6 text-white/80 hover:text-white rounded-full"
                onClick={onZoomOut}
            >
                <MagnifyingGlassMinus weight="bold" className="w-3 h-3" />
            </Button>
            <button
                type="button"
                onClick={onFitZoom}
                title="Fit image to screen"
                className="text-xs text-white/90 hover:text-white min-w-10 text-center font-mono"
            >
                {Math.round(zoom * 100)}%
            </button>
            <Button
                size="icon"
                variant="ghost"
                aria-label="Zoom in"
                className="h-6 w-6 text-white/80 hover:text-white rounded-full"
                onClick={onZoomIn}
            >
                <MagnifyingGlassPlus weight="bold" className="w-3 h-3" />
            </Button>
        </div>
    );
}
