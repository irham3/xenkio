import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { PaperPage } from '@/components/shared/paper-page';
import { SceneTag } from '@/components/tools/start-scene';

/** A Word document going in, a PDF page coming out. */
export function WordToPdfScene() {
    return (
        <>
            <PaperPage title=".docx" color="#2b579a" className="theme-fixed absolute top-[14%] left-[2%] -rotate-5" />
            <span className="theme-fixed absolute top-[38%] left-[41%] grid size-14 place-items-center rounded-full bg-[#0a1a2a] text-white">
                <ArrowRight className="size-7" weight="bold" />
            </span>
            <PaperPage title=".pdf" color="#b23a1e" className="theme-fixed absolute top-[20%] right-[3%] rotate-4" />
            <SceneTag className="bottom-[3%] left-[26%] -rotate-2">Layout kept on the page</SceneTag>
        </>
    );
}
