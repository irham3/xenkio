import { SceneTag, Snap } from '@/components/tools/start-scene';

/** A photo with the hidden details it carries struck out. */
export function MetadataScene() {
    return (
        <>
            <Snap className="top-[6%] left-[2%] w-[62%] -rotate-4" caption={<span>spacewalk.jpg</span>} />
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] right-[2%] bottom-[10%] z-10 flex w-[11.5rem] rotate-3 flex-col gap-2 p-4 pl-7 text-[1.0625rem]">
                <i className="absolute top-1/2 left-2 size-3 -translate-y-1/2 rounded-full border-2 border-[#0a1a2a]" />
                <s className="decoration-[#a3301a] decoration-2">Author</s>
                <s className="decoration-[#a3301a] decoration-2">Camera</s>
                <s className="decoration-[#a3301a] decoration-2">Location</s>
                <s className="decoration-[#a3301a] decoration-2">Date taken</s>
            </span>
            <SceneTag className="bottom-[4%] left-[6%] -rotate-2">Hidden details removed</SceneTag>
        </>
    );
}
