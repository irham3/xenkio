'use client';

import React from 'react';
import { STAMP_TEMPLATES } from '../constants';
import { StampTemplate } from '../types';

interface StampPickerProps {
    onSelect: (template: StampTemplate) => void;
}

export function StampPicker({ onSelect }: StampPickerProps) {
    return (
        <div className="space-y-3">
            <h2 className="text-xl font-semibold text-ink">Add a stamp</h2>
            <div className="grid grid-cols-2 gap-2">
                {STAMP_TEMPLATES.map((template) => (
                    <button
                        type="button"
                        key={template.id}
                        onClick={() => onSelect(template)}
                        className="btn-secondary min-h-12 px-3 text-center leading-tight whitespace-normal"
                    >
                        {template.name}
                    </button>
                ))}
            </div>
        </div>
    );
}
