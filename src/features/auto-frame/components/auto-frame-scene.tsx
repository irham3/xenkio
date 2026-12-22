import { SAMPLE_PHOTO, SceneTag, Snap } from '@/components/tools/start-scene';

/** A wide shot with a tall frame on the person, beside the upright video that frame gives. */
export function AutoFrameScene() {
    return (
        <>
            <Snap className="top-[10%] left-0 w-[72%] -rotate-2">
                <i className="absolute inset-y-[4%] left-[34%] w-[36%] border-[3px] border-[#ffe08a] shadow-[0_0_0_20rem_rgb(10_26_42/0.6)]" />
            </Snap>
            <span className="theme-fixed absolute right-[2%] bottom-[4%] block aspect-[9/16] w-[29%] rotate-3 bg-white p-2 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <picture className="contents">
                    <img src={SAMPLE_PHOTO} alt="" decoding="async" className="size-full scale-100 object-cover" />
                </picture>
            </span>
            <SceneTag className="bottom-[8%] left-[10%] -rotate-3">Follows faces</SceneTag>
        </>
    );
}
