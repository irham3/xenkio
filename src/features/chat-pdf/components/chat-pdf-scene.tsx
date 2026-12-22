import { SceneTag } from '@/components/tools/start-scene';

/** A page with one passage marked, a question about it, and the page number that answers. */
export function ChatPdfScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[6%] left-[4%] flex h-[88%] w-[56%] -rotate-2 flex-col gap-3 bg-white p-5 text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <b className="text-[1.0625rem] font-semibold">Agreement</b>
                {['100%', '92%', '70%', '100%'].map((width, index) => (
                    <i key={index} className="block h-1 bg-[#c2d0db]" style={{ width }} />
                ))}
                <span className="-mx-1 flex flex-col gap-3 bg-[#ffe08a] p-2">
                    <i className="block h-1 bg-[#0a1a2a]" />
                    <i className="block h-1 w-4/5 bg-[#0a1a2a]" />
                </span>
                {['100%', '85%', '95%'].map((width) => (
                    <i key={width} className="block h-1 bg-[#c2d0db]" style={{ width }} />
                ))}
                <span className="mt-auto self-end text-[0.9375rem]">Page 2</span>
            </span>
            <SceneTag className="top-[12%] right-0 rotate-3">When is payment due?</SceneTag>
            <span className="theme-fixed absolute right-[2%] bottom-[22%] block w-[42%] -rotate-2 bg-[#9fd4f2] p-3 text-[1.0625rem] font-semibold text-[#0a1a2a] shadow-[0_6px_14px_rgb(10_40_70/0.28)]">
                See the marked lines on page 2
            </span>
        </>
    );
}
