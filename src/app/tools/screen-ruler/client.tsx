'use client';

import dynamic from 'next/dynamic';

const ScreenRuler = dynamic(
    () => import('@/features/screen-ruler/components/screen-ruler').then((mod) => mod.ScreenRuler),
    {
        ssr: false,
        loading: () => <p className="min-h-[420px] text-gray-600">Loading screen ruler…</p>,
    },
);

export function ScreenRulerClient() {
    return <ScreenRuler />;
}
