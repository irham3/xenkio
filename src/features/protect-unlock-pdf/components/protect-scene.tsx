import { Lock, LockOpen } from '@phosphor-icons/react/dist/ssr';
import { PaperPage } from '@/components/shared/paper-page';
import { SceneTag } from '@/components/tools/start-scene';

/** A locked page beside an open one. */
export function ProtectScene() {
    return (
        <>
            <PaperPage title="Locked" className="theme-fixed absolute top-[10%] left-[8%] -rotate-5" />
            <span className="theme-fixed absolute top-[38%] left-[26%] z-10 grid size-24 place-items-center bg-[#0a1a2a] text-white shadow-[0_6px_14px_rgb(10_40_70/0.28)]">
                <Lock className="size-12" weight="fill" />
            </span>
            <PaperPage title="Open" color="#486f17" className="theme-fixed absolute top-[16%] right-[6%] rotate-5" />
            <span className="theme-fixed absolute top-[10%] right-[4%] grid size-14 place-items-center rounded-full bg-[#ffe08a] text-[#0a1a2a]">
                <LockOpen className="size-8" weight="bold" />
            </span>
            <SceneTag className="bottom-[4%] left-[24%] -rotate-2">Add or remove a password</SceneTag>
        </>
    );
}
