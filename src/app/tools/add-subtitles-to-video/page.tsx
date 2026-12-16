import { Metadata } from 'next';
import { ToolPage } from '@/components/tools/tool-page';
import { AddSubtitlesClient } from './client';

export const metadata: Metadata = {
    title: 'Add Subtitles to a Video Automatically, Free and Private',
    description:
        'Transcribe a video into timed captions on your device, fix the words, pick a look and burn them in, or save SRT and VTT. The video is never uploaded.',
    keywords: [
        'add subtitles to video',
        'auto captions',
        'burn subtitles into video',
        'hardcode subtitles',
        'video caption generator',
        'srt generator',
        'subtitle otomatis',
        'tambah subtitle ke video',
        'buat caption video',
    ],
};

export default function AddSubtitlesPage() {
    return (
        <ToolPage
            slug="add-subtitles-to-video"
            name="Add Subtitles to Video"
            category="MultimediaApplication"
            features={[
                'Transcribes speech into timed captions with Whisper, running in the browser',
                'Twenty spoken languages, Indonesian and English included',
                'Or start from your own SRT or VTT file',
                'Edit every caption and its start and end time while the video plays',
                'Three looks: subtitle box, outline, and big words a few at a time for shorts',
                'Text size, position and colour, previewed on the video',
                'Burns the captions into an MP4, or adds a subtitle track without re-encoding',
                'Saves SRT and VTT files for YouTube and video editors',
                'Runs in the browser; videos are never uploaded',
            ]}
            tool={<AddSubtitlesClient />}
        >
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">How it works</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    Choose the spoken language and a speech model. Fast is a smaller download; Accurate
                                    catches more words, especially in Indonesian.
                                </li>
                                <li>
                                    The model writes timed captions in this tab. Long sentences are split into lines
                                    short enough to read, and their time is shared by length.
                                </li>
                                <li>
                                    Play the video to check them. Fix a word, move a start or end time, or delete a
                                    caption. The preview uses the same font and size as the saved video.
                                </li>
                            </ul>
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Saving and limits</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    Burned in: the captions become part of the picture, so they show on every app and
                                    site. The picture is re-encoded, which takes a while for long or 4K videos.
                                </li>
                                <li>
                                    Subtitle track: picture and sound are copied as they are, so it is quick. Viewers
                                    turn the captions on in their player; social apps usually ignore the track.
                                </li>
                                <li>
                                    Burned-in text covers languages written in the Latin alphabet for now. Other
                                    languages can be saved as a track, SRT or VTT.
                                </li>
                                <li>
                                    Video saves use a video engine (ffmpeg) and transcription uses a speech model, each
                                    downloaded once with a button and kept for offline use.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
