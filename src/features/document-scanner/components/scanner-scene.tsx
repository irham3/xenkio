import { SceneTag } from '@/components/tools/start-scene';

/** A photo of a page on a desk with its four corners found. */
export function ScannerScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[3%] left-[6%] block h-[80%] w-[84%] -rotate-2 bg-[#5b4632] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <svg viewBox="0 0 340 250" preserveAspectRatio="none" className="absolute inset-0 size-full">
                    <polygon points="92,28 262,50 238,226 58,200" fill="#f7fafc" />
                    <path
                        d="M108 70l112 15M105 94l126 17M101 118l84 11M98 142l122 17M95 166l100 14"
                        stroke="#9fb2c1"
                        strokeWidth="6"
                    />
                    <polygon points="92,28 262,50 238,226 58,200" fill="none" stroke="#5cc0f5" strokeWidth="3" />
                    {[
                        [92, 28],
                        [262, 50],
                        [238, 226],
                        [58, 200],
                    ].map(([x, y]) => (
                        <circle key={x} cx={x} cy={y} r="10" fill="#ffe08a" stroke="#0a1a2a" strokeWidth="3" />
                    ))}
                </svg>
            </span>
            <SceneTag className="right-[3%] bottom-[5%] rotate-2">Photo to flat page</SceneTag>
        </>
    );
}
