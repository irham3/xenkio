'use client';

import React from 'react';
import { PDFStamp, ChecklistItem } from '../types';
import { Input } from '@/components/ui/input';
import { Trash } from '@phosphor-icons/react/dist/ssr';
import { v4 as uuidv4 } from 'uuid';
import { Slider } from '@/components/ui/slider';

interface StampContentEditorProps {
    stamp: PDFStamp;
    onUpdate: (id: string, updates: Partial<PDFStamp>) => void;
}

export function StampContentEditor({ stamp, onUpdate }: StampContentEditorProps) {
    switch (stamp.type) {
        case 'approval':
            return <ApprovalEditor stamp={stamp} onUpdate={onUpdate} />;
        case 'date':
            return <DateEditor stamp={stamp} onUpdate={onUpdate} />;
        case 'checklist':
            return <ChecklistEditor stamp={stamp} onUpdate={onUpdate} />;
        case 'notes':
            return <NotesEditor stamp={stamp} onUpdate={onUpdate} />;
        case 'cost':
            return <CostEditor stamp={stamp} onUpdate={onUpdate} />;
        default:
            return null;
    }
}

function ApprovalEditor({ stamp, onUpdate }: StampContentEditorProps) {
    return (
        <div className="space-y-3">
            <h3 className="text-xl font-semibold text-ink">Approval stamp</h3>
            <div>
                <label className="block">
                    <span className="mb-1 block font-medium text-ink">Label</span>
                    <Input
                        value={stamp.label || ''}
                        onChange={(e) => onUpdate(stamp.id, { label: e.target.value })}
                        placeholder="APPROVED"
                    />
                </label>
            </div>
            <div>
                <label className="block">
                    <span className="mb-1 block font-medium text-ink">Signer name</span>
                    <Input
                        value={stamp.signerName || ''}
                        onChange={(e) => onUpdate(stamp.id, { signerName: e.target.value })}
                        placeholder="John Doe"
                    />
                </label>
            </div>
            <div>
                <label className="block">
                    <span className="mb-1 block font-medium text-ink">Date</span>
                    <Input
                        type="date"
                        value={stamp.date ?? ''}
                        onChange={(e) => onUpdate(stamp.id, { date: e.target.value })}
                    />
                </label>
            </div>
        </div>
    );
}

function DateEditor({ stamp, onUpdate }: StampContentEditorProps) {
    return (
        <div className="space-y-3">
            <h3 className="text-xl font-semibold text-ink">Date stamp</h3>
            <div>
                <label className="block">
                    <span className="mb-1 block font-medium text-ink">Label</span>
                    <Input
                        value={stamp.dateLabel || ''}
                        onChange={(e) => onUpdate(stamp.id, { dateLabel: e.target.value })}
                        placeholder="Date"
                    />
                </label>
            </div>
            <div>
                <label className="block">
                    <span className="mb-1 block font-medium text-ink">Date</span>
                    <Input
                        type="date"
                        value={stamp.date ?? ''}
                        onChange={(e) => onUpdate(stamp.id, { date: e.target.value })}
                    />
                </label>
            </div>
        </div>
    );
}

function ChecklistEditor({ stamp, onUpdate }: StampContentEditorProps) {
    const items = stamp.checklist || [];

    const toggleItem = (itemId: string) => {
        const updated = items.map((item) => (item.id === itemId ? { ...item, checked: !item.checked } : item));
        onUpdate(stamp.id, { checklist: updated });
    };

    const updateItemText = (itemId: string, text: string) => {
        const updated = items.map((item) => (item.id === itemId ? { ...item, text } : item));
        onUpdate(stamp.id, { checklist: updated });
    };

    const addItem = () => {
        const newItem: ChecklistItem = {
            id: uuidv4(),
            text: `Item ${items.length + 1}`,
            checked: false,
        };
        onUpdate(stamp.id, { checklist: [...items, newItem] });
    };

    const removeItem = (itemId: string) => {
        onUpdate(stamp.id, { checklist: items.filter((i) => i.id !== itemId) });
    };

    return (
        <div className="space-y-3">
            <h3 className="text-xl font-semibold text-ink">Checklist stamp</h3>
            <div>
                <label className="block">
                    <span className="mb-1 block font-medium text-ink">Title</span>
                    <Input
                        value={stamp.checklistTitle || ''}
                        onChange={(e) => onUpdate(stamp.id, { checklistTitle: e.target.value })}
                        placeholder="Checklist"
                    />
                </label>
            </div>
            <div className="space-y-1.5">
                <span className="block font-medium text-ink">Items</span>
                {items.map((item) => (
                    <div key={item.id} className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            aria-label={`Mark "${item.text}" as done`}
                            checked={item.checked}
                            onChange={() => toggleItem(item.id)}
                            className="size-[1.125rem] shrink-0 cursor-pointer accent-primary"
                        />
                        <Input
                            aria-label="Item text"
                            value={item.text}
                            onChange={(e) => updateItemText(item.id, e.target.value)}
                            className="flex-1"
                        />
                        <button
                            type="button"
                            aria-label={`Remove "${item.text}"`}
                            onClick={() => removeItem(item.id)}
                            className="flex size-11 shrink-0 items-center justify-center text-gray-600 transition-colors hover:text-error-600"
                        >
                            <Trash className="w-3.5 h-3.5" weight="bold" />
                        </button>
                    </div>
                ))}
                <button type="button" className="link-action" onClick={addItem}>
                    Add item
                </button>
            </div>
        </div>
    );
}

function NotesEditor({ stamp, onUpdate }: StampContentEditorProps) {
    return (
        <div className="space-y-3">
            <h3 className="text-xl font-semibold text-ink">Notes stamp</h3>
            <div>
                <label className="block">
                    <span className="mb-1 block font-medium text-ink">Notes</span>
                    <textarea
                        value={stamp.notes || ''}
                        onChange={(e) => onUpdate(stamp.id, { notes: e.target.value })}
                        placeholder="Write your notes..."
                        className="field h-24 w-full resize-none"
                    />
                </label>
            </div>
        </div>
    );
}

function CostEditor({ stamp, onUpdate }: StampContentEditorProps) {
    return (
        <div className="space-y-3">
            <h3 className="text-xl font-semibold text-ink">Cost or fee stamp</h3>
            <div>
                <label className="block">
                    <span className="mb-1 block font-medium text-ink">Label</span>
                    <Input
                        value={stamp.costLabel || ''}
                        onChange={(e) => onUpdate(stamp.id, { costLabel: e.target.value })}
                        placeholder="Total"
                    />
                </label>
            </div>
            <div className="flex gap-2">
                <div className="w-24">
                    <label className="block">
                        <span className="mb-1 block font-medium text-ink">Currency</span>
                        <Input
                            value={stamp.costCurrency ?? ''}
                            onChange={(e) => onUpdate(stamp.id, { costCurrency: e.target.value })}
                            placeholder="IDR"
                        />
                    </label>
                </div>
                <div className="flex-1">
                    <label className="block">
                        <span className="mb-1 block font-medium text-ink">Amount</span>
                        <Input
                            type="number"
                            value={stamp.costAmount || ''}
                            onChange={(e) => onUpdate(stamp.id, { costAmount: e.target.value })}
                            placeholder="0"
                        />
                    </label>
                </div>
            </div>
        </div>
    );
}

interface StampAppearanceProps {
    stamp: PDFStamp;
    pageCount: number;
    onRotate: (rotation: number) => void;
    onOpacity: (opacity: number) => void;
    onCopyToAllPages: () => void;
}

export function StampAppearance({ stamp, pageCount, onRotate, onOpacity, onCopyToAllPages }: StampAppearanceProps) {
    return (
        <div className="mt-3 space-y-3">
            <label className="block">
                <span className="mb-1 block font-medium text-ink">Rotation: {stamp.rotation}&deg;</span>
                <Slider
                    aria-label="Stamp rotation"
                    min={-180}
                    max={180}
                    step={5}
                    value={[stamp.rotation]}
                    onValueChange={([v]) => onRotate(v)}
                />
            </label>
            <label className="block">
                <span className="mb-1 block font-medium text-ink">Opacity: {Math.round(stamp.opacity * 100)}%</span>
                <Slider
                    aria-label="Stamp opacity"
                    min={10}
                    max={100}
                    step={5}
                    value={[Math.round(stamp.opacity * 100)]}
                    onValueChange={([v]) => onOpacity(v / 100)}
                />
            </label>
            {pageCount > 1 && (
                <button type="button" onClick={onCopyToAllPages} className="btn-secondary w-full">
                    Copy to all pages
                </button>
            )}
        </div>
    );
}
