import { PaperPage } from '@/components/shared/paper-page';
import { SceneTag, Snap } from '@/components/tools/start-scene';

/** A page heavy with a photo, held in a clamp. */
export function SqueezeScene() {
    return (
        <>
            <span className="absolute top-[8%] left-[24%] block -rotate-2">
                <PaperPage title="Report" color="#B83A2B" className="h-64 w-48" />
                <Snap tape={false} className="top-[4.5rem] left-5 w-36 p-1 pb-1 shadow-none" />
            </span>
            <span className="absolute top-[2%] left-[12%] h-6 w-[64%] -rotate-2 rounded-sm bg-[#0a89cc]" />
            <span className="absolute bottom-[6%] left-[14%] h-6 w-[64%] -rotate-2 rounded-sm bg-[#0a89cc]" />
            <SceneTag className="right-0 bottom-[22%] rotate-3">Text stays sharp</SceneTag>
        </>
    );
}
