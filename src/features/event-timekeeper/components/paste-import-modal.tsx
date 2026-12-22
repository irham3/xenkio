'use client';

import { EventItem } from '../types';
import { parseCSV } from '../utils/import-export';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useState } from 'react';
import { toast } from 'sonner';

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
                    <DialogTitle>Paste schedule</DialogTitle>
                </DialogHeader>

                <div className="space-y-3">
                    <p className="text-ink">Paste spreadsheet rows as title, presenter, duration (minutes), notes</p>
                    <pre className="overflow-x-auto bg-washi-deep p-3 font-mono text-ink">
                        {`Opening Ceremony\tMC\t10\tWelcome speech
Keynote Session\tJohn Doe\t45\tFuture of Tech
Coffee Break\t-\t15\tNetworking time`}
                    </pre>
                    <textarea
                        aria-label="Schedule text"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Paste your schedule here..."
                        className="field h-64 w-full font-mono placeholder:text-gray-600"
                    />
                </div>

                <DialogFooter>
                    <button type="button" onClick={onClose} className="link-action">
                        Cancel
                    </button>
                    <button type="button" onClick={handleImport} disabled={!text.trim()} className="btn-primary">
                        Import sessions
                    </button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
