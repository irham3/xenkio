import { SceneTag } from '@/components/tools/start-scene';

/** A signature written on the line at the foot of a page. */
export function SignScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[4%] left-[6%] flex h-[86%] w-[22rem] max-w-[90%] -rotate-2 flex-col gap-3 p-6">
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <span className="relative mt-auto block border-t-2 border-[#0a1a2a] pt-2 text-[0.9375rem]">
                    Signed by the client
                    <svg viewBox="0 0 220 70" fill="none" className="absolute -top-14 left-4 h-16 w-52">
                        <path
                            d="M6 52c14-24 30-48 38-42s-20 52-10 52 24-34 34-32-8 24 2 24 16-18 26-18-2 16 8 16 18-14 30-14-4 14 8 14 30-10 70-24"
                            stroke="#0b4f8a"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                        />
                    </svg>
                </span>
            </span>
            <SceneTag className="top-[14%] right-[3%] rotate-4">Draw, type or upload</SceneTag>
        </>
    );
}
