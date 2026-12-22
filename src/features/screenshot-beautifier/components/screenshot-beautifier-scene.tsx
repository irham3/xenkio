import { SceneTag } from '@/components/tools/start-scene';

/** A plain app window set on a coloured backdrop, with an email address blacked out. */
export function ScreenshotBeautifierScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[5%] left-0 block h-[84%] w-full bg-[linear-gradient(135deg,#ffd84d,#f08a4b)]" />
            <span className="theme-fixed absolute top-[17%] left-[11%] block w-[78%] overflow-hidden rounded-xl bg-white text-[#0a1a2a] shadow-[0_14px_28px_rgb(10_40_70/0.35)]">
                <span className="flex gap-1.5 bg-[#e6edf3] px-3 py-2.5">
                    {['#e5484d', '#f2b50f', '#3f9b3f'].map((color) => (
                        <i key={color} className="block size-3 rounded-full" style={{ background: color }} />
                    ))}
                </span>
                <span className="flex flex-col gap-3 px-5 py-5">
                    <b className="text-[1.0625rem] font-semibold">Account</b>
                    <span className="flex items-center gap-3">
                        <span className="text-[0.9375rem]">Email</span>
                        <i className="block h-5 w-36 bg-[#0a1a2a]" />
                    </span>
                    <i className="block h-2 w-full bg-[#c2d0db]" />
                    <i className="block h-2 w-3/5 bg-[#c2d0db]" />
                </span>
            </span>
            <SceneTag className="right-[5%] bottom-[3%] rotate-3">Hide private text</SceneTag>
        </>
    );
}
