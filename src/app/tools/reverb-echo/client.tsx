'use client';

import dynamic from 'next/dynamic';

const ReverbEcho = dynamic(
    () => import('@/features/reverb-echo/components/reverb-echo').then((mod) => mod.ReverbEcho),
    {
        ssr: false,
        loading: () => <div className="min-h-100" aria-busy="true" />,
    },
);

export function ReverbEchoClient() {
    return <ReverbEcho />;
}
