'use client';

import dynamic from 'next/dynamic';

const AudioEditor = dynamic(
    () => import('@/features/audio-editor/components/audio-editor').then((mod) => mod.AudioEditor),
    {
        ssr: false,
        loading: () => <div className="min-h-100" aria-busy="true" />,
    },
);

export function AudioEditorClient({ mode = 'audio' }: { mode?: 'audio' | 'video' }) {
    return <AudioEditor mode={mode} />;
}
