'use client';

import dynamic from 'next/dynamic';

// WebCodecs and the video element only exist in the browser
const VideoEditor = dynamic(
    () => import('@/features/video-editor/components/video-editor').then((mod) => mod.VideoEditor),
    {
        ssr: false,
        loading: () => (
            <div className="flex min-h-100 flex-col items-center justify-center gap-4">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-primary-600"></div>
                <p className="text-gray-600">Loading video editor...</p>
            </div>
        ),
    },
);

export function VideoEditorClient() {
    return <VideoEditor />;
}
