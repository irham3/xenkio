import type { Metadata } from 'next';
import { AudioEraser } from '@/features/audio-eraser/components/audio-eraser';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Split the sound of a video or audio file into voice, music and background noise on your device, set a volume for each layer, and save the result. No upload.';

export const metadata: Metadata = {
    title: 'AI Audio Eraser: Remove Music or Noise, Keep the Voice',
    description: DESCRIPTION,
    keywords: [
        'audio eraser',
        'remove background noise from video',
        'remove music from video',
        'separate voice and music',
        'vocal isolator',
        'lower the music volume',
        'change the volume of the voice',
        'hapus musik dan noise dari video',
        'pisahkan suara dan musik',
    ],
};

export default function AudioEraserPage() {
    return (
        <ToolPage
            slug="audio-eraser"
            name="AI Audio Eraser"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Splits the sound into Voice, Background noise and Music, or into Voice, Noise, Drums, Bass and Other instruments',
                'One volume slider per layer from 0 to 150%, with a mute button',
                'Quick settings: original mix, voice only, no music, no background noise',
                'Play your mix and switch to the original to compare, with the picture of a video beside it',
                'Save a video with the new sound, a WAV file or an MP3 file; the picture of a video is not compressed again',
                'Open-Unmix, Mel-Band RoFormer and HTDemucs for the split, GTCRN for the noise, all openly licensed',
                'Runs in your browser; files never leave your device',
            ]}
            tool={<AudioEraser />}
        >
            <ToolGuide
                title="How does the AI Audio Eraser work?"
                summary="The AI Audio Eraser takes a video or audio file apart into layers and lets you set the volume of each one: the voice, the background noise and the music. First a model separates the voices from everything else. A small speech model then takes the hiss, hum and room sound out of the voice, and what it took out becomes the noise layer. At 100% each, the layers add up to your original. Everything runs in your browser, so the file is never uploaded."
                questions={[
                    {
                        question: 'How are the three layers made?',
                        answer: 'The separation model splits the recording into vocals and the rest, which is the Music layer. GTCRN, a small speech enhancement model, then cleans the vocals. The cleaned result is the Voice layer, and the difference between the vocals and the cleaned voice is the Background noise layer. The cleaner works at 16 kHz on one channel, so only that difference is taken out; the high frequencies and the stereo image of the voice are kept.',
                    },
                    {
                        question: 'Which model should I pick?',
                        answer: 'Mel-Band RoFormer gives the cleanest split of voice and music, but needs a browser with WebGPU and is the largest download of the two. Open-Unmix is much smaller, runs on any browser and lets more music into the voice. The two four-instrument choices, Open-Unmix and HTDemucs, also split the music into drums, bass and other instruments, so you can turn each one down separately. HTDemucs is the cleanest of them and is slow without a graphics card. The page shows the exact size of each download, including the runtime that runs the model, before you start it, and the models are saved for offline use.',
                    },
                    {
                        question: 'Why is some music still in the voice, or some voice missing?',
                        answer: 'The layers are estimates. Sounds that overlap in pitch and time, such as a singer and a guitar, or a voice and a crowd, cannot be pulled apart perfectly, so some of one layer ends up in another. A voice that is quiet, or a mix that is loud, makes it worse. Speech that is not clearly in front of the music, and singing with reverb, are the hardest cases. Try the RoFormer model, and keep the music at a low volume instead of muting it, which often sounds more natural.',
                    },
                    {
                        question: 'What does 150% do, and why was my volume lowered?',
                        answer: 'A layer at 150% is one and a half times as loud as it was in the recording. When the sum of the layers goes past the loudest level a file can hold, the whole mix is lowered a little instead of being clipped, and the page says by how many decibels. Playback in the browser is not lowered, so a very loud mix can sound harsher while you listen than in the file you save.',
                    },
                    {
                        question: 'What happens to the picture of a video?',
                        answer: 'It is copied into the new MP4 file as it is, with no second compression, so it keeps its quality and the file is made quickly. Only the sound is encoded again, as AAC at 192 kbps. A video whose picture format cannot go into an MP4 file will fail to save; save WAV or MP3 and use a video editor in that case. Audio is saved as WAV or MP3 at 44.1 kHz stereo.',
                    },
                    {
                        question: 'How long can the file be?',
                        answer: 'The layers are kept in memory while you listen and set the volumes, roughly one to two gigabytes for each ten minutes of sound. Files of ten minutes or more may fail on a phone or a computer with little memory. Cut a long recording into parts first. The time it takes depends on the model and on whether your browser can use the graphics card.',
                    },
                    {
                        question: 'Can I use it on any recording?',
                        answer: 'Use it on recordings you made or have permission to edit. Do not present an edited recording as the original, for example as evidence, in news, or in a dispute, and say it was edited where that matters. Removing a voice or music from someone else’s work does not give you the rights to it.',
                    },
                    {
                        question: 'Which licences do the models use?',
                        answer: 'Open-Unmix (Inria), HTDemucs (Meta AI) and GTCRN (Xiaobin Rong) are MIT licensed, and the Mel-Band RoFormer student model (musetric) is Apache-2.0. All of them allow commercial use. They are listed on the credits page. The ONNX Runtime that runs them is MIT licensed.',
                    },
                ]}
            />
        </ToolPage>
    );
}
