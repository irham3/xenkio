import { PaperPage } from '@/components/shared/paper-page';
import { SceneTag } from '@/components/tools/start-scene';

/** Pages laid side by side, with one picked up to move. */
export function OrganizeScene() {
    return (
        <>
            <PaperPage title="1" className="theme-fixed absolute top-[18%] left-[2%] -rotate-2" />
            <PaperPage title="3" color="#486f17" className="theme-fixed absolute top-[7%] left-[34%] z-10 rotate-7" />
            <span className="absolute top-[27%] left-[65%] h-[11.75rem] w-[8.5rem] border-2 border-dashed border-[#0272ad]" />
            <SceneTag className="bottom-[4%] left-[22%] -rotate-2">Drag a page into place</SceneTag>
        </>
    );
}
