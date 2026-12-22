import { Key } from '@phosphor-icons/react/dist/ssr';
import { PaperPage } from '@/components/shared/paper-page';
import { SceneTag } from '@/components/tools/start-scene';

/** A file turned into scrambled text that only a key opens. */
export function EncryptorScene() {
    return (
        <>
            <PaperPage title="Any file" className="theme-fixed absolute top-[8%] left-[3%] -rotate-4" />
            <span className="theme-fixed absolute top-[20%] right-[4%] block w-[13rem] rotate-3 bg-[#0a1a2a] p-4 font-mono text-[1.0625rem] leading-7 break-all text-[#9fd4f2] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <b className="block text-white">file.age</b>
                k9#Qv2xL7pZr4mT8wB1nY6cH3sF0dJ
            </span>
            <span className="theme-fixed absolute bottom-[14%] left-[35%] z-10 grid size-20 -rotate-12 place-items-center rounded-full bg-[#ffe08a] text-[#0a1a2a] shadow-[0_6px_14px_rgb(10_40_70/0.28)]">
                <Key className="size-10" weight="bold" />
            </span>
            <SceneTag className="bottom-[2%] left-[6%] -rotate-2">Locked with a password or key</SceneTag>
        </>
    );
}
