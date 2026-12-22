'use client';

import { CheckCircle } from '@phosphor-icons/react';
import { readiness, type ToolDownloads } from '@/lib/downloads/by-tool';
import { formatDownloadSize } from '@/lib/downloads/format';
import type { ItemState } from '@/lib/downloads/store';

interface ToolReadinessProps {
    tool: ToolDownloads;
    items: Record<string, ItemState>;
}

/** One line on what a tool still has to download on this device. */
export function ToolReadiness({ tool, items }: ToolReadinessProps) {
    const need = readiness(tool, items);

    switch (need.state) {
        case 'checking':
            return <span>Checking…</span>;
        case 'downloading':
            return <span>Downloading</span>;
        case 'unavailable':
            return <span>Not available on this device</span>;
        case 'ready':
            return (
                <span className="inline-flex items-center gap-1 text-success-700">
                    <CheckCircle aria-hidden="true" weight="fill" className="size-4" />
                    Saved
                </span>
            );
        case 'missing': {
            const size = `${need.from ? 'from ' : ''}${formatDownloadSize(need.bytes)}`;
            return <span>{need.optional ? `Optional, ${size}` : size}</span>;
        }
    }
}
