import { FilmStrip, SceneTag, Snap } from '@/components/tools/start-scene';

/** A few frames cut from a film, playing again as one picture. */
export function GifScene() {
    return (
        <>
            <FilmStrip className="top-[8%] left-[-2%] w-[104%] -rotate-3" />
            <Snap
                className="bottom-[2%] left-[24%] w-[52%] rotate-2"
                photoClassName="scale-150"
                caption={<span>spacewalk.gif</span>}
            />
            <SceneTag className="right-[6%] bottom-[12%] rotate-4">Loops</SceneTag>
        </>
    );
}
