import { Metadata } from 'next';
import { AutoTrim } from '@/features/auto-trim/components/auto-trim';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Cut a long video down to its liveliest moments. Pick a length such as 15, 30 or 60 seconds and save one short MP4 made of the parts with the most motion and sound. No upload, no model to download.';

export const metadata: Metadata = {
    title: 'Auto Trim: Cut a Long Video Down to Its Liveliest Moments',
    description: DESCRIPTION,
    keywords: [
        'auto trim video',
        'shorten video',
        'video highlights',
        'cut video to 30 seconds',
        'make a highlight reel',
        'auto cut video online',
        'potong video otomatis',
        'ringkas video',
    ],
    alternates: { canonical: '/tools/auto-trim' },
};

export default function AutoTrimPage() {
    return (
        <ToolPage
            slug="auto-trim"
            name="Auto Trim"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'Pick a length: 15, 30 or 60 seconds, a share of the video, or any value in between',
                'Parts of 2 to 6 seconds with the most motion, picture changes and sound',
                'A strip shows every chosen part; press one to leave it out',
                'Kept in the order they happen',
                'Play the result, then save it as MP4',
                'No model to download, and the video never leaves your device',
            ]}
            tool={<AutoTrim />}
        >
            <ToolGuide
                title="How does Auto Trim work?"
                summary="Auto Trim looks at your video in half-second steps and scores each step by how much happens in it. Motion counts most, then how loud the sound is, then sudden picture changes such as a cut between shots. It smooths those scores, picks the best parts of 2 to 6 seconds until the length you asked for is used up, and joins them in the order they happen. It is a plain calculation on your device, not a neural network, so there is no model to download and nothing to license. The video is not uploaded."
                questions={[
                    {
                        question: 'What does it miss?',
                        answer: 'It judges motion and sound, not meaning. A quiet, still moment that matters, such as a speech given in a calm voice or a slow reveal, scores low and may be left out, and a noisy or shaky stretch with nothing in it may be kept. A video that is lively all the way through gives the picker little to choose between. Check the result, and press a part on the strip to leave it out. Moving the length slider picks again.',
                    },
                    {
                        question: 'How is it different from Jump Cut?',
                        answer: 'Jump Cut removes silences: it finds the pauses in a talking video and cuts those out, so the speech stays whole. Auto Trim keeps highlights: it drops the dull stretches and keeps the busiest ones, up to a length you set. Use Jump Cut to tighten a talk, and Auto Trim to turn a long clip of a walk, a match or a game into a short one.',
                    },
                    {
                        question: 'How long does it take?',
                        answer: 'Reading a long video takes a while, because the page jumps to a picture every quarter of a second and compares it with the one before. Videos over ten minutes are read at half that rate. Saving the short video then encodes it again, which takes longer for large or detailed pictures. Both steps show progress and can be cancelled. Short clips of a few minutes work best.',
                    },
                    {
                        question: 'What if my video has no sound?',
                        answer: 'The picks then rest on motion and picture changes alone, and the saved video has a silent sound track.',
                    },
                    {
                        question: 'What does it save?',
                        answer: 'An MP4 with H.264 video and AAC sound, at the original size and at most 60 frames a second. A short fade at each join keeps the sound from clicking. Some videos, for example certain HEVC files, cannot be played by every browser; the page then says it cannot read the motion.',
                    },
                ]}
            />
        </ToolPage>
    );
}
