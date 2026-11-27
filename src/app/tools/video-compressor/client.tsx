"use client"

import dynamic from 'next/dynamic'

// Dynamic import with SSR disabled | FFmpeg.wasm only works in browser
const VideoCompressor = dynamic(
    () => import("@/features/video-compressor/components/video-compressor").then(mod => mod.VideoCompressor),
    {
        ssr: false,
        loading: () => (
            <div className="flex flex-col items-center justify-center min-h-100 gap-4">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-gray-200 border-t-primary-600"></div>
                <p className="text-gray-500 animate-pulse">Loading video compressor...</p>
            </div>
        ),
    }
)

export function VideoCompressorClient() {
    return (
        <div className="container mx-auto px-4 py-12 max-w-5xl">
            {/* Rendered on the server; the tool itself is browser only */}
            {/* Header */}
            <div className="text-center space-y-4 mb-12">
                <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900">
                    Video Compressor
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                    Compress MP4, WebM, MOV videos directly in your browser. <br /> No upload needed, your files stay private.
                </p>
            </div>

            <VideoCompressor />
        </div>
    )
}
