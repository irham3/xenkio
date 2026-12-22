import { SceneTag } from '@/components/tools/start-scene';

/** Three packed boxes, one for each kind of archive. */
export function ArchiveScene() {
    return (
        <>
            <span className="theme-fixed absolute bottom-[6%] left-[4%] h-[8.5rem] w-[11rem] block bg-[#c99a62] text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <i className="absolute inset-y-0 left-1/2 block w-8 -translate-x-1/2 bg-[#ead9b0]" />
                <b className="absolute bottom-3 left-3 bg-white px-2 py-0.5 text-[1.0625rem]">.rar</b>
            </span>
            <span className="theme-fixed absolute bottom-[6%] left-[50%] h-[7rem] w-[10rem] block bg-[#c99a62] text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <i className="absolute inset-y-0 left-1/2 block w-8 -translate-x-1/2 bg-[#ead9b0]" />
                <b className="absolute bottom-3 left-3 bg-white px-2 py-0.5 text-[1.0625rem]">.7z</b>
            </span>
            <span className="theme-fixed absolute bottom-[50%] left-[16%] h-[6.5rem] w-[9.5rem] -rotate-6 block bg-[#c99a62] text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <i className="absolute inset-y-0 left-1/2 block w-8 -translate-x-1/2 bg-[#ead9b0]" />
                <b className="absolute bottom-3 left-3 bg-white px-2 py-0.5 text-[1.0625rem]">.tar.gz</b>
            </span>
            <SceneTag className="top-[12%] right-[4%] rotate-3">Opens what ZIP tools miss</SceneTag>
        </>
    );
}
