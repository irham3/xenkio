import { PaperPage } from '@/components/shared/paper-page';
import { SceneTag } from '@/components/tools/start-scene';

/** One page saved as printed pictures. */
export function PdfToImageScene() {
    return (
        <>
            <PaperPage title="Page 1" className="theme-fixed absolute top-[6%] left-[3%] -rotate-4" />
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[14%] left-[42%] -rotate-3 flex w-[8rem] flex-col gap-2 p-2">
                <span className="flex h-[7.5rem] flex-col gap-2 bg-[#eaf1f6] p-3">
                    <i className="block h-2 w-3/5 bg-[#0a1a2a]" />
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-4/5" />
                    <i className="mt-auto block h-2 w-2/5 bg-[#0272ad]" />
                </span>
                <span className="text-[0.9375rem]">.jpg</span>
            </span>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[34%] left-[64%] rotate-6 flex w-[8rem] flex-col gap-2 p-2">
                <span className="flex h-[7.5rem] flex-col gap-2 bg-[#eaf1f6] p-3">
                    <i className="block h-2 w-3/5 bg-[#0a1a2a]" />
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-4/5" />
                    <i className="mt-auto block h-2 w-2/5 bg-[#0272ad]" />
                </span>
                <span className="text-[0.9375rem]">.png</span>
            </span>
            <SceneTag className="bottom-[4%] left-[12%] -rotate-2">Every page, a picture</SceneTag>
        </>
    );
}
