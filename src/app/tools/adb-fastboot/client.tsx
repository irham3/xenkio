'use client';

import dynamic from 'next/dynamic';

const DeviceTools = dynamic(
    () => import('@/features/device-tools/components/device-tools').then((mod) => mod.DeviceTools),
    { ssr: false, loading: () => <div className="min-h-80" /> },
);

export function DeviceToolsClient() {
    return <DeviceTools />;
}
