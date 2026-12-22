import { FilmStrip, SceneTag } from '@/components/tools/start-scene';

/** A wide film above, and the same film pressed into a much narrower one. */
export function VideoCompressorScene() {
    return (
        <>
            <FilmStrip className="top-[6%] left-[-2%] w-[104%] -rotate-2" />
            <span className="absolute bottom-[16%] left-[16%] h-[26%] w-[5%] border-y-4 border-l-4 border-[#0a1a2a]" />
            <span className="absolute right-[16%] bottom-[16%] h-[26%] w-[5%] border-y-4 border-r-4 border-[#0a1a2a]" />
            <FilmStrip className="bottom-[19%] left-[23%] w-[54%]" />
            <SceneTag className="bottom-0 left-[34%] rotate-2">Fewer MB</SceneTag>
        </>
    );
}
