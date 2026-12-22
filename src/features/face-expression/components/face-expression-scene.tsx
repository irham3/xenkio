import { SceneTag } from '@/components/tools/start-scene';

/** A drawn face, not a real person, with the mouth and brows set by the two arguments. */
function DrawnFace({ mouth, brows }: { mouth: string; brows: string }) {
    return (
        <svg viewBox="0 0 100 100" className="block w-full" fill="none" stroke="#0a1a2a" strokeLinecap="round">
            <circle cx="50" cy="50" r="44" fill="#9fd4f2" strokeWidth="3" />
            <path d={brows} strokeWidth="4" />
            <circle cx="35" cy="45" r="4" fill="#0a1a2a" />
            <circle cx="65" cy="45" r="4" fill="#0a1a2a" />
            <path d={mouth} strokeWidth="4" />
        </svg>
    );
}

/** One face before and after, over the slider that moves the smile. */
export function FaceExpressionScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[8%] left-[6%] block w-[37%] md:left-[2%] md:w-[45%] -rotate-4 bg-white p-3 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <DrawnFace mouth="M34 70 H66" brows="M28 34 H42 M58 34 H72" />
            </span>
            <span className="theme-fixed absolute top-[16%] right-[6%] block w-[37%] md:right-[2%] md:w-[45%] rotate-4 bg-white p-3 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <DrawnFace mouth="M31 64 Q50 84 69 64" brows="M28 31 Q35 26 42 31 M58 31 Q65 26 72 31" />
            </span>
            <span className="theme-fixed absolute bottom-[5%] left-[8%] block w-[84%] bg-white px-4 py-3 text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <span className="relative block h-5">
                    <i className="absolute top-2 block h-1 w-full rounded-full bg-[#c2d0db]" />
                    <i className="absolute top-0 left-[72%] block size-5 rounded-full bg-[#0a1a2a]" />
                </span>
                <span className="mt-1 flex justify-between text-[0.9375rem]">
                    <span>Frown</span>
                    <span>Smile</span>
                </span>
            </span>
            <SceneTag className="top-[2%] left-[34%] rotate-2">Same face</SceneTag>
        </>
    );
}
