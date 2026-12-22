import { SceneTag, Wave } from '@/components/tools/start-scene';

/** One recording pulled apart: the voice stays in colour, the music fades out. */
export function VoiceScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[4%] left-[2%] block h-36 w-[90%] -rotate-2 bg-white shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <Wave className="inset-x-5 top-4" />
            </span>
            <span className="theme-fixed absolute right-[2%] bottom-[6%] block h-36 w-[90%] rotate-2 bg-[#ffe08a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <Wave className="inset-x-5 top-4 opacity-30" color="#0a1a2a" />
            </span>
            <SceneTag className="top-[24%] left-[-2%] -rotate-3">Voice stays</SceneTag>
            <SceneTag className="right-[-1%] bottom-[2%] rotate-3">Music goes</SceneTag>
        </>
    );
}
