import { SceneTag, Snap } from '@/components/tools/start-scene';

/** A frame with a crop box on it, over a timeline with a start and an end handle. */
export function VideoEditorScene() {
    return (
        <>
            <Snap className="top-[4%] left-[10%] w-[72%] rotate-1">
                <i className="absolute inset-y-[10%] left-[24%] w-[54%] border-2 border-white shadow-[0_0_0_20rem_rgb(10_26_42/0.55)]">
                    <b className="absolute -top-1 -left-1 size-3.5 border-t-4 border-l-4 border-white" />
                    <b className="absolute -right-1 -bottom-1 size-3.5 border-r-4 border-b-4 border-white" />
                </i>
            </Snap>
            <span className="theme-fixed absolute bottom-[6%] left-0 block h-12 w-full bg-[#0a1a2a]">
                <i className="absolute inset-y-1 left-[18%] w-[52%] border-x-[10px] border-y-2 border-[#ffe08a] bg-[#9fd4f2]/40" />
                <i className="absolute -inset-y-2 left-[42%] w-1 bg-white" />
            </span>
            <SceneTag className="right-0 bottom-[22%] rotate-4">Trim and crop</SceneTag>
        </>
    );
}
