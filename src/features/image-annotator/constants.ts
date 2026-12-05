import React from 'react';
import {
    ArrowUpRight,
    Square,
    Circle,
    TextT,
    Pencil,
    Minus as LineIcon,
    Cursor,
    EyeSlash,
} from '@phosphor-icons/react/dist/ssr';
import type { AnnotationTool } from './types';

// ─────────────────────────────────────────────────────────────────────────────
// Preset colors
// ─────────────────────────────────────────────────────────────────────────────

export const COLOR_PRESETS = [
    '#EF4444', // red
    '#F97316', // orange
    '#EAB308', // yellow
    '#22C55E', // green
    '#3B82F6', // blue
    '#8B5CF6', // purple
    '#EC4899', // pink
    '#FFFFFF', // white
    '#000000', // black
];

// ─────────────────────────────────────────────────────────────────────────────
// Tool definitions
// ─────────────────────────────────────────────────────────────────────────────

export const TOOLS: { id: AnnotationTool; label: string; icon: React.ElementType; cursor: string }[] = [
    { id: 'select', label: 'Select / Pan', icon: Cursor, cursor: 'default' },
    { id: 'arrow', label: 'Arrow', icon: ArrowUpRight, cursor: 'crosshair' },
    { id: 'rectangle', label: 'Rectangle', icon: Square, cursor: 'crosshair' },
    { id: 'ellipse', label: 'Ellipse', icon: Circle, cursor: 'crosshair' },
    { id: 'line', label: 'Line', icon: LineIcon, cursor: 'crosshair' },
    { id: 'text', label: 'Text', icon: TextT, cursor: 'text' },
    { id: 'freehand', label: 'Freehand', icon: Pencil, cursor: 'crosshair' },
    { id: 'sensor', label: 'Censor (pixelate)', icon: EyeSlash, cursor: 'crosshair' },
];
