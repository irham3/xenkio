import { PaperPage } from '@/components/shared/paper-page';
import { SceneTag } from '@/components/tools/start-scene';

/** A printed page and the same content as plain Markdown. */
export function DocToMdScene() {
    return (
        <>
            <PaperPage title="Report" className="theme-fixed absolute top-[8%] left-[4%] -rotate-4" />
            <span className="theme-fixed absolute top-[30%] left-[38%] z-10 block w-[60%] rotate-2 bg-[#0a1a2a] p-4 font-mono text-[0.9375rem] leading-7 whitespace-pre text-white shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                {'# Report\n\n- first point\n- second point\n\n| item | total |'}
            </span>
            <SceneTag className="bottom-[2%] left-[6%] -rotate-2">Page to Markdown</SceneTag>
        </>
    );
}
