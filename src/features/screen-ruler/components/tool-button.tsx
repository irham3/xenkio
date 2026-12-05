'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export function ToolButton({
    active,
    icon: Icon,
    label,
    onClick,
}: {
    active: boolean;
    icon: React.ElementType;
    label: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            title={label}
            aria-pressed={active}
            className={cn(
                'h-11 px-3 rounded-lg border inline-flex items-center gap-2 text-sm font-medium transition-colors',
                active
                    ? 'border-primary-300 bg-primary-50 text-primary-800'
                    : 'border-gray-200 bg-surface text-gray-600 hover:bg-gray-50 hover:border-gray-300',
            )}
        >
            <Icon className="w-4 h-4" weight="duotone" />
            <span>{label}</span>
        </button>
    );
}
