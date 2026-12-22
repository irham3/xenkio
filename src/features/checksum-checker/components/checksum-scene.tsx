import { Check } from '@phosphor-icons/react/dist/ssr';
import { SceneTag } from '@/components/tools/start-scene';

/** The published checksum and the file\u2019s own, matching. */
export function ChecksumScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[8%] left-[4%] -rotate-3 flex w-[19rem] flex-col gap-1 p-4">
                <b className="text-[1.0625rem]">Published SHA-256</b>
                <span className="font-mono text-[0.9375rem]">e3b0c442 98fc1c14 9afbf4c8</span>
            </span>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[42%] left-[18%] rotate-2 flex w-[19rem] flex-col gap-1 p-4">
                <b className="text-[1.0625rem]">Your download</b>
                <span className="font-mono text-[0.9375rem]">e3b0c442 98fc1c14 9afbf4c8</span>
            </span>
            <span className="theme-fixed absolute top-[31%] right-[5%] z-10 grid size-16 place-items-center rounded-full bg-[#486f17] text-white shadow-[0_6px_14px_rgb(10_40_70/0.28)]">
                <Check className="size-9" weight="bold" />
            </span>
            <SceneTag className="bottom-[5%] left-[10%] -rotate-2">Same file, same checksum</SceneTag>
        </>
    );
}
