import { Metadata } from 'next';
import { SlowMotion } from '@/features/slow-motion/components/slow-motion';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Slow a short video to half or quarter speed, or raise it to 60 fps, with an AI model on your device drawing the frames in between. No upload.';

export const metadata: Metadata = {
    title: 'AI Slow Motion: Slow Down a Video or Smooth It to 60 fps',
    description: DESCRIPTION,
    keywords: [
        'slow motion',
        'ai slow motion',
        'frame interpolation',
        'slow down video',
        'smooth video',
        'increase fps',
        '24 fps to 60 fps',
        'rife',
        'video slow mo',
        'perlambat video',
        'video slow motion online',
    ],
};

export default function SlowMotionPage() {
    return (
        <ToolPage
            slug="slow-motion"
            name="AI Slow Motion"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                '2× or 4× slower, or the same speed raised to 60 fps',
                'Pick the part of the video to slow, up to 20 seconds on a device with WebGPU',
                'RIFE model, a 10 MB Fast or a 21 MB Detailed download, then it works offline',
                'Scene cuts are held, not blended into a double picture',
                'Progress, time left measured on your own device, and Cancel at any moment',
                'Original and result played side by side, then saved as MP4',
                'Videos never leave your device',
            ]}
            tool={<SlowMotion />}
        >
            <ToolGuide
                title="How does AI Slow Motion work?"
                summary="A normal video has no pictures between its frames, so slowing it down only holds each frame longer and the motion jerks. This tool asks a model to draw the missing frames: for every two neighbouring frames it estimates how each part of the picture moved, and builds a frame that shows the scene part of the way along. With enough of them the clip slows down and still looks smooth. The model runs in your browser, on the graphics card where WebGPU exists, and the video is never uploaded."
                questions={[
                    {
                        question: 'What does 2×, 4× and Smooth to 60 fps mean?',
                        answer: '2× slower puts one new frame between every two, and 4× puts three, then plays them at the original frame rate, so the clip lasts two or four times as long. Smooth to 60 fps keeps the speed and the length and fills the grid of 60 frames a second: from 30 fps every second frame is new, from 24 fps most of them are. A clip that already runs near 60 fps is refused, because there is nothing to add. Slowed clips are saved without sound, because stretching the sound to that length would change its pitch. Smooth clips keep their sound where the MP4 format can hold it.',
                    },
                    {
                        question: 'Why are length and size limited?',
                        answer: 'Every new frame is one run of the model, so the time grows with the number of frames and the pixels in each. On a device with WebGPU a range can be up to 600 source frames (20 seconds at 30 fps) and frames are made at up to 1280 pixels across. A bigger video is made at that size, so a 1080p clip comes out at 1280 × 720. Without WebGPU the processor does the work, about ten times slower, so the limits are 90 frames and 640 pixels across. This is also why you pick the part to slow instead of the whole video: the new frames are only drawn for that part.',
                    },
                    {
                        question: 'How long will it take?',
                        answer: 'It depends on your device, so the page does not guess before it starts. It measures its own speed while it works and shows the time left after a few seconds of the range are done. For reference, one new frame at 1280 × 704 took about 0.1 seconds with WebGPU and about 1.5 seconds on the processor in Chrome on one recent laptop. Your device may be several times slower or faster. You can cancel at any time.',
                    },
                    {
                        question: 'Where does it go wrong?',
                        answer: 'The new frames are estimates, so they can be wrong. Fast motion, large movement between frames, thin objects that cross each other (a fence, a bicycle spoke, hair), water, smoke, repeating patterns and text moving across the picture can smear, wobble or leave a ghost. Motion blur from the camera is kept, not removed. The Detailed model holds up better in hard motion and downloads twice as much. A cut between two shots would show both shots at once if it were blended, so the tool spots cuts and holds the first shot until the second begins. Watch the whole result before you use it.',
                    },
                    {
                        question: 'Can I use it on any video?',
                        answer: 'Use it on videos you own or have permission to edit. Interpolated frames show things that were never filmed, so do not present a slowed or smoothed clip as an unedited record, for example in news, evidence or a sports ruling, and say it was edited where that matters.',
                    },
                    {
                        question: 'Which models and licences does it use?',
                        answer: 'Both models are RIFE (Real-Time Intermediate Flow Estimation, Huang and others, ECCV 2022) from the Practical-RIFE project by hzwer. Fast is version 4.17 lite and Detailed is version 4.9, as ONNX files pinned to one revision on Hugging Face. Practical-RIFE states that its code and its model weights are under the MIT licence, which allows commercial use, and both ONNX model cards say MIT. The licence text is served at /models/slow-motion/LICENSE-RIFE.txt and the models are listed on the credits page. Nothing else is downloaded beyond the model and the runtime.',
                    },
                ]}
            />
        </ToolPage>
    );
}
