import { FilmStrip, SceneTag, Wave } from '@/components/tools/start-scene';

/** A wave on paper with a part selected between two handles. */
export function AudioEditorScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[20%] left-0 h-[52%] w-full -rotate-1 bg-white shadow-[0_8px_18px_rgb(10_40_70/0.28)]" />
            <Wave className="top-[32%] left-[4%] w-[92%]" color="#0272ad" />
            <span className="absolute top-[16%] left-[34%] h-[60%] w-[30%] border-x-4 border-[#0a1a2a] bg-[#ffe08a]/45">
                <i className="absolute -top-1 -left-2.5 size-4 bg-[#0a1a2a]" />
                <i className="absolute -right-2.5 -bottom-1 size-4 bg-[#0a1a2a]" />
            </span>
            <SceneTag className="top-[2%] left-[30%] -rotate-3">Select a part</SceneTag>
            <SceneTag className="right-[4%] bottom-[8%] rotate-3">Cut, fade, join</SceneTag>
        </>
    );
}

/** A film on top and only its sound below. */
export function ExtractAudioScene() {
    return (
        <>
            <FilmStrip className="top-[8%] left-[6%] w-[88%] rotate-2" />
            <span className="absolute top-[42%] left-1/2 h-[14%] w-1 bg-[#0a1a2a]" />
            <i className="absolute top-[52%] left-[48.1%] size-4 rotate-45 border-r-4 border-b-4 border-[#0a1a2a]" />
            <Wave className="bottom-[4%] left-0 w-full" />
            <SceneTag className="right-0 bottom-[34%] rotate-4">Sound only</SceneTag>
        </>
    );
}
