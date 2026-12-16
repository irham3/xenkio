import { Metadata } from 'next';
import { VideoToGifClient } from './client';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Video to GIF Converter',
    description:
        'Convert video files (MP4, WebM, MOV) to animated GIFs directly in your browser. Trim clips, adjust FPS and resolution. No upload, no watermark, and your video stays on your device.',
    keywords: [
        'video to gif',
        'video to gif converter',
        'mp4 to gif',
        'convert video to gif',
        'gif maker',
        'online gif converter',
        'free gif maker',
        'video gif maker online',
        'konversi video ke gif',
        'ubah video jadi gif',
    ],
};

export default function VideoToGifPage() {
    return (
        <ToolPage
            slug="video-to-gif"
            name="Video to GIF Converter"
            category="MultimediaApplication"
            features={[
                'Convert MP4, WebM, MOV, AVI, MKV to GIF',
                'Trim video clips with start time and duration',
                'Adjustable frame rate (5-30 fps)',
                'Adjustable width (160-1280px)',
                'Quality presets (Low, Medium, High, Ultra)',
                'Fast encoder, or gifski for more colours per frame',
                'No server upload | 100% client-side',
                'Instant download, no watermarks',
            ]}
            tool={<VideoToGifClient />}
        >
            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Limits</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>Input can be MP4, WebM, MOV, AVI or MKV, with no set size limit.</li>
                                <li>A clip runs from 0.5 to 30 seconds, at 5 to 30 fps and 160 to 1280 px wide.</li>
                                <li>
                                    Your browser must be able to read the video, so convert unreadable files to MP4
                                    (H.264) or WebM first.
                                </li>
                            </ul>
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Smaller GIFs</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    A GIF frame holds at most 256 colors. Fast builds one palette for the clip; Best
                                    colours (gifski) makes a palette per frame and dithers, so gradients band less.
                                </li>
                                <li>
                                    Best colours is slower, can give a larger file, and needs a short clip or a small
                                    width.
                                </li>
                                <li>They are often larger than the source video.</li>
                                <li>Shorten the clip or lower the width or frame rate to reduce file size.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
