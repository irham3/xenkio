import { SceneTag, Snap } from '@/components/tools/start-scene';

/** A frame of video with a caption written into the picture, and the subtitle file it came from. */
export function SubtitleScene() {
    return (
        <>
            <Snap className="top-[4%] left-[2%] w-[82%] -rotate-2" tape="blue">
                <span className="absolute bottom-[30%] left-1/2 -translate-x-1/2 bg-black/80 px-3 py-1 text-lg font-semibold whitespace-nowrap text-white">
                    Stepping outside now
                </span>
            </Snap>
            <span className="theme-fixed absolute right-0 bottom-0 flex w-[34%] rotate-4 flex-col gap-2 bg-white p-4 text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <b className="text-[1.0625rem] font-semibold">words.srt</b>
                {['75%', '100%', '55%', '90%'].map((width) => (
                    <i key={width} className="block h-1 bg-[#c2d0db]" style={{ width }} />
                ))}
            </span>
            <SceneTag className="bottom-0 left-[6%] -rotate-3">Written into the video</SceneTag>
        </>
    );
}
