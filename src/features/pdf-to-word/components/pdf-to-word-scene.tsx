import { PaperPage } from '@/components/shared/paper-page';
import { SceneTag } from '@/components/tools/start-scene';

/** A page whose line is selected and ready to be edited. */
export function PdfToWordScene() {
    return (
        <>
            <PaperPage title=".pdf" color="#b23a1e" className="theme-fixed absolute top-[4%] left-[6%] -rotate-7" />
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[24%] left-[32%] z-10 flex w-[15rem] rotate-2 flex-col gap-3 p-4">
                <b className="text-[1.0625rem]">.docx</b>
                <span className="text-[1.0625rem]">Work starts on</span>
                <span className="w-fit bg-[#9fd4f2] text-[1.0625rem]">
                    2 March
                    <i className="ml-0.5 inline-block h-5 w-0.5 translate-y-1 bg-[#0a1a2a]" />
                </span>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
            </span>
            <SceneTag className="bottom-[3%] left-[8%] -rotate-2">Text you can edit</SceneTag>
        </>
    );
}
