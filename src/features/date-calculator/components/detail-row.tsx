'use client';

import { cn } from '@/lib/utils';

interface DetailRowProps {
    icon: React.ReactNode;
    label: string;
    value: string;
    color?: string;
}

export function DetailRow({ icon, label, value, color = 'text-gray-600' }: DetailRowProps) {
    return (
        <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
            <div className="flex items-center gap-3">
                <div
                    className={cn(
                        'w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center',
                        color
                    )}
                >
                    {icon}
                </div>
                <span className="text-sm text-gray-600">{label}</span>
            </div>
            <span className="text-sm font-semibold text-ink">{value}</span>
        </div>
    );
}
