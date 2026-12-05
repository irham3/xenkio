'use client';

import React, { useState, useRef, useEffect } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Text input overlay component
// ─────────────────────────────────────────────────────────────────────────────

export interface TextInputState {
    canvasX: number;
    canvasY: number;
    screenX: number;
    screenY: number;
    /** CSS pixels per canvas pixel inside the zoomed wrapper */
    scale: number;
}

interface TextInputOverlayProps {
    position: TextInputState;
    color: string;
    fontSize: number;
    onSubmit: (text: string) => void;
    onCancel: () => void;
}

export function TextInputOverlay({ position, color, fontSize, onSubmit, onCancel }: TextInputOverlayProps) {
    const [value, setValue] = useState('');
    const ref = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        ref.current?.focus();
    }, []);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (value.trim()) onSubmit(value);
            else onCancel();
        }
        if (e.key === 'Escape') onCancel();
    };

    return (
        <textarea
            ref={ref}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => {
                if (value.trim()) onSubmit(value);
                else onCancel();
            }}
            className="absolute z-20 bg-transparent border border-dashed resize-none outline-none min-w-[100px]"
            style={{
                left: position.screenX,
                top: position.screenY,
                color,
                fontSize: fontSize * position.scale,
                fontFamily: 'sans-serif',
                fontWeight: 'bold',
                lineHeight: 1.25,
                caretColor: color,
                borderColor: color,
                padding: '2px',
            }}
            rows={1}
            placeholder="Type here..."
            aria-label="Annotation text"
        />
    );
}
