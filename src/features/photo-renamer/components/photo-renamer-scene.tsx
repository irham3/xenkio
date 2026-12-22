import { Snap } from '@/components/tools/start-scene';

const NAMES = [
    ['IMG_0412.jpg', '2024-06-01_0001.jpg'],
    ['DSC_9981.jpg', '2024-06-01_0002.jpg'],
    ['photo (3).jpg', '2024-06-02_0003.jpg'],
];

/** A print, and a list where each old file name is crossed out beside its dated one. */
export function PhotoRenamerScene() {
    return (
        <>
            <Snap className="top-[5%] left-[26%] w-[48%] -rotate-3" photoClassName="object-top" />
            <span className="theme-fixed absolute bottom-[4%] left-[2%] block w-[96%] rotate-1 bg-white px-4 py-2 text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                {NAMES.map(([before, after]) => (
                    <span key={before} className="flex justify-between gap-3 py-1 font-mono text-[0.8125rem]">
                        <s className="text-[#52616f]">{before}</s>
                        <b className="font-semibold">{after}</b>
                    </span>
                ))}
            </span>
        </>
    );
}
