import { SceneTag, Snap } from '@/components/tools/start-scene';

/** A note tucked behind a photo, so only its top edge and first words show. */
export function SteganographyScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[4%] left-[30%] block h-[60%] w-[66%] rotate-6 bg-[#ffe08a] px-5 py-3 font-mono text-[1.0625rem] text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                Meet me at noon
            </span>
            <Snap
                className="bottom-[5%] left-[7%] w-[62%] md:left-[5%] md:w-[70%] -rotate-3"
                tape="blue"
                photoClassName="object-top"
            />
            <SceneTag className="right-[3%] bottom-[2%] rotate-3">The message is inside</SceneTag>
        </>
    );
}
