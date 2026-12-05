'use client';

import { ClipboardText, Table } from '@phosphor-icons/react/dist/ssr';
import { InputMode } from '../lib/input';

// ── Input Mode Toggle ──────────────────────────────────────────────────────

export function InputModeToggle({ mode, onModeChange }: { mode: InputMode; onModeChange: (m: InputMode) => void }) {
    return (
        <div className="inline-flex items-center rounded-full bg-washi-deep p-0.5 [&_button]:min-h-11 [&_button]:rounded-full">
            <button
                onClick={() => onModeChange('form')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    mode === 'form'
                        ? 'bg-ink text-white'
                        : 'text-gray-600 hover:text-gray-700'
                }`}
            >
                <Table className="w-3.5 h-3.5"  weight="duotone"/>
                Form
            </button>
            <button
                onClick={() => onModeChange('paste')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    mode === 'paste'
                        ? 'bg-ink text-white'
                        : 'text-gray-600 hover:text-gray-700'
                }`}
            >
                <ClipboardText className="w-3.5 h-3.5"  weight="duotone"/>
                Paste
            </button>
        </div>
    );
}
