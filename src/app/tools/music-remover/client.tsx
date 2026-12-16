'use client';

import dynamic from 'next/dynamic';

const MusicRemover = dynamic(
    () => import('@/features/music-remover/components/music-remover').then((mod) => mod.MusicRemover),
    {
        ssr: false,
        loading: () => (
            <div className="flex min-h-80 flex-col items-center justify-center gap-4">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-primary-600" />
                <p className="text-gray-600">Loading music remover...</p>
            </div>
        ),
    },
);

export function MusicRemoverClient() {
    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <MusicRemover />
        </div>
    );
}
