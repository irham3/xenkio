import { Metadata } from 'next';
import { ToolPage } from '@/components/tools/tool-page';
import { ReverbEchoClient } from './client';

export const metadata: Metadata = {
    title: 'Add Reverb and Echo to Audio or Video Online',
    description:
        'Give a voice, song or video a grand reverb or echo. Pick a space, adjust length, level and echo while it plays, then save MP3, WAV or the video. Nothing is uploaded.',
    keywords: [
        'add reverb to audio',
        'add echo to voice',
        'add reverb to video',
        'online reverb',
        'echo effect online',
        'vocal reverb',
        'efek gema suara',
        'tambah reverb ke video',
        'suara menggema',
    ],
};

export default function ReverbEchoPage() {
    return (
        <ToolPage
            slug="reverb-echo"
            name="Reverb & Echo"
            category="MultimediaApplication"
            features={[
                'Opens MP3, WAV, M4A, Ogg and FLAC, or the sound of an MP4, MOV, WebM or MKV video',
                'Nine spaces from a small room to a stadium, plus a counted echo',
                'Reverb level, length, pre-delay, space size, low and high cut, each with a slider and fine steps',
                'Echo with time between repeats, number of repeats, level and tone',
                'Live preview with a switch between the original and the effect',
                'Studio voice shaping for speech and recitation',
                'Evens out loudness to -14 LUFS with peaks under -1.5 dB',
                'Saves the video with its picture untouched, or MP3, M4A, Ogg, WAV or FLAC',
                'Runs in the browser; files are never uploaded',
            ]}
            tool={<ReverbEchoClient />}
        >
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">How it works</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    Choose a space first: Studio and Warm add a little room, Grand and Majestic give a
                                    long, wide reverb. Then move any slider while the sound plays to hear the change.
                                </li>
                                <li>
                                    Reverb level is measured against the voice: at 0 dB the reverb is as loud as the
                                    voice itself. Pre-delay leaves a short gap so words stay clear under a long reverb.
                                </li>
                                <li>
                                    The reverb is calculated from a model of the space, not a recording, so there is
                                    nothing extra to download for the preview or for WAV.
                                </li>
                                <li>Switch between Original and With effect at any time to compare.</li>
                            </ul>
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Saving and limits</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    A video keeps its picture and length; only the sound is replaced. Turn on Hold the
                                    last frame to let the echo fade after the end, which re-encodes the picture and
                                    takes longer.
                                </li>
                                <li>
                                    Video, MP3, M4A and FLAC use an audio engine (ffmpeg) that you download once with a
                                    button. WAV and Ogg need nothing extra.
                                </li>
                                <li>
                                    The sound is held in memory, about 23 MB for each minute of stereo, so very long
                                    recordings need a lot of free memory.
                                </li>
                                <li>
                                    Studio voice is tuned for one voice. Turn it off for music so the mix is left as it
                                    is.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
