import { Metadata } from 'next';
import { AutoFrame } from '@/features/auto-frame/components/auto-frame';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Turn a wide video into 9:16, 4:5 or 1:1 with a virtual camera that follows the faces in it, zooming and panning smoothly. Free, on your device, no upload.';

export const metadata: Metadata = {
    title: 'Auto Frame Video: Crop to Vertical with a Camera That Follows Faces',
    description: DESCRIPTION,
    keywords: [
        'auto frame video',
        'auto reframe',
        'auto framing',
        'face tracking video crop',
        'horizontal to vertical video',
        'convert 16:9 to 9:16',
        'crop video for reels',
        'crop video for tiktok',
        'video vertikal otomatis',
        'auto framing video online',
    ],
};

export default function AutoFramePage() {
    return (
        <ToolPage
            slug="auto-frame"
            name="Auto Frame Video"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Finds faces on your device and keeps them in the shot as people move',
                'Output in 9:16, 4:5, 1:1 or 16:9',
                'Wide, medium or close framing, on everyone or only the main person',
                'Calm, normal or quick camera, with a dead zone so small movements do not shake the shot',
                'Live preview next to the original before anything is written',
                'Sound kept. Videos never leave your device',
            ]}
            tool={<AutoFrame />}
        >
            <ToolGuide
                title="How does auto framing work?"
                summary="A small face detector looks at the video ten times a second, on your device, and the faces it finds are linked from frame to frame. From those, the tool works out where a camera operator would point: faces a little above the middle, room at the sides, and the shot widened when people spread out. The path is then smoothed forward and backward in time, so the camera starts and stops gently instead of chasing every twitch. Each frame is cropped along that path and written to a new MP4 with the original sound."
                questions={[
                    {
                        question: 'How is this different from auto framing on a phone?',
                        answer: 'A phone frames while you record, so it can only react to what has already happened. Here the whole video is known before the camera path is made, so a move can start a moment early and settle without overshooting. The catch is that the phone crops from the full sensor, while this tool can only crop from the video you give it.',
                    },
                    {
                        question: 'Will the result be sharp?',
                        answer: 'The crop is a part of the original picture, so it has fewer pixels than the original. A 1080p landscape video cropped to 9:16 gives 606 × 1080 at the widest, and zooming in lowers that further. The zoom is limited to three times so the picture does not fall apart. A 4K source gives a sharp 1080 × 1920 result.',
                    },
                    {
                        question: 'What if someone turns away from the camera?',
                        answer: 'The tool follows faces, so a person seen from behind or far away may not be found. The camera holds its last position for a moment and then widens to the whole frame. Videos where people face the camera most of the time work best.',
                    },
                    {
                        question: 'What do the settings change?',
                        answer: 'Shape is the size of the result. Distance is how close the shot is, from wide (more of the body) to close (the face fills the shot). Follow keeps every face in the shot or stays on the largest one. Camera sets how fast it reacts. All four change the preview at once, without looking for the faces again.',
                    },
                    {
                        question: 'Is my video uploaded?',
                        answer: 'No. The face detector (YuNet) and the engine that runs it, 22 MB together, are downloaded once and run in your browser, and the video is read, cropped and written on your device.',
                    },
                ]}
            />
        </ToolPage>
    );
}
