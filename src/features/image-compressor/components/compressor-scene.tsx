import { SceneTag, Snap } from '@/components/tools/start-scene';

/** One photo, and the same photo in a much smaller print. */
export function CompressorScene() {
    return (
        <>
            <Snap className="top-[6%] left-[2%] w-[64%] -rotate-3" caption={<span>spacewalk.png</span>} />
            <Snap className="right-[4%] bottom-[6%] w-[40%] rotate-4" tape="blue" />
            <SceneTag className="bottom-[4%] left-[14%] -rotate-3">Same photo, fewer KB</SceneTag>
        </>
    );
}
