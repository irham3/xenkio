'use client';

import dynamic from 'next/dynamic';

const AddCaptions = dynamic(
    () => import('@/features/subtitle-burn-in/components/add-captions').then((mod) => mod.AddCaptions),
    {
        ssr: false,
        loading: () => <div className="min-h-100" aria-busy="true" />,
    },
);

export function AddSubtitlesClient() {
    return <AddCaptions />;
}
