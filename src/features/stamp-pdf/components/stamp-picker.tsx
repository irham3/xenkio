'use client';

import React from 'react';
import { STAMP_TEMPLATES } from '../constants';
import { StampTemplate } from '../types';
import { cn } from '@/lib/utils';

interface StampPickerProps {
    onSelect: (template: StampTemplate) => void;
}

export function StampPicker({ onSelect }: StampPickerProps) {
    return (
        <div className="space-y-3">
            <h2 className="text-sm font-semibold text-ink">Add stamp</h2>
            <div className="grid grid-cols-2 gap-2">
                {STAMP_TEMPLATES.map((template) => (
                    <button
                        type="button"
                        key={template.id}
                        onClick={() => onSelect(template)}
                        className={cn(
                            'flex min-h-14 items-center gap-2 rounded-xl border border-gray-200 bg-surface p-2.5',
                            'transition-colors hover:border-primary-300 hover:bg-primary-50',
                            'text-left cursor-pointer group',
                        )}
                    >
                        <template.icon
                            weight="bold"
                            className="w-5 h-5 text-gray-500 group-hover:text-brand flex-shrink-0"
                        />
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-gray-700 group-hover:text-primary-700 truncate">
                                {template.name}
                            </p>
                            <p className="text-xs text-gray-500 capitalize">{template.type}</p>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}
