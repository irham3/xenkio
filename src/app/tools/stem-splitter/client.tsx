'use client';

import dynamic from 'next/dynamic';

const StemSplitter = dynamic(
    () => import('@/features/music-remover/components/stem-splitter').then((mod) => mod.StemSplitter),
    { ssr: false, loading: () => <div className="min-h-80" /> },
);

export function StemSplitterClient() {
    return (
        <div className="w-full">
            <StemSplitter />
        </div>
    );
}
