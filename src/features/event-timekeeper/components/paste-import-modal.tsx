'use client';

import { EventItem } from '../types';
import { parseCSV } from '../utils/import-export';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { useState } from 'react';
import { toast } from 'sonner';
import { ClipboardText, Info } from '@phosphor-icons/react/dist/ssr';

interface PasteImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    onImport: (events: EventItem[]) => void;
}

export function PasteImportModal({ isOpen, onClose, onImport }: PasteImportModalProps) {
    const [text, setText] = useState('');

    const handleImport = () => {
        if (!text.trim()) return;
        const parsed = parseCSV(text);
        if (parsed.length > 0) {
            onImport(parsed);
            setText('');
        } else {
            toast.error('No sessions found. Check the format above.');
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-150">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <ClipboardText className="w-5 h-5 text-primary-500"  weight="duotone"/>
                        Paste Schedule
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="bg-primary-50 border border-primary-100 rounded-lg p-3 text-xs text-primary-800">
                        <div className="flex items-center gap-2 font-semibold mb-1">
                            <Info className="w-3.5 h-3.5"  weight="duotone"/>
                            Format Guide
                        </div>
                        <p className="mb-2">
                            Copy rows from Excel/Sheets or use the format below (Title, Presenter, Duration, Notes):
                        </p>
                        <pre className="bg-white/50 p-2 rounded border border-primary-200 font-mono overflow-x-auto">
                            {`Opening Ceremony\tMC\t10\tWelcome speech
Keynote Session\tJohn Doe\t45\tFuture of Tech
Coffee Break\t-\t15\tNetworking time`}
                        </pre>
                    </div>

                    <textarea
                        aria-label="Schedule text"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Paste your schedule here..."
                        className="field w-full h-64 text-sm font-mono"
                    />
                </div>

                <DialogFooter>
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-ink transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleImport}
                        disabled={!text.trim()}
                        className="px-6 py-2 text-sm font-medium text-white bg-ink rounded-full hover:bg-primary-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                    >
                        Import Sessions
                    </button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
