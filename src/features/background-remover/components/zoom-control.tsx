'use client';

import { MagnifyingGlassPlus, MagnifyingGlassMinus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';

interface ZoomControlProps {
    zoom: number;
    onZoomIn: () => void;
    onZoomOut: () => void;
}

export function ZoomControl({ zoom, onZoomIn, onZoomOut }: ZoomControlProps) {
    return (
        <div className="flex items-center sm:absolute sm:left-4 sm:bottom-4 gap-2 bg-white/10 rounded-full px-3 py-1">
            <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6 text-white/80 hover:text-white rounded-full"
                onClick={onZoomOut}
            >
                <MagnifyingGlassMinus weight="duotone" className="w-3 h-3" />
            </Button>
            <span className="text-xs text-white/90 min-w-8 text-center font-mono">{Math.round(zoom * 100)}%</span>
            <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6 text-white/80 hover:text-white rounded-full"
                onClick={onZoomIn}
            >
                <MagnifyingGlassPlus weight="duotone" className="w-3 h-3" />
            </Button>
        </div>
    );
}
