import { SceneTag } from '@/components/tools/start-scene';

/** A database file and the rows one of its tables holds. */
export function SqliteScene() {
    return (
        <>
            <svg viewBox="0 0 120 160" className="theme-fixed absolute top-[8%] left-[2%] h-[13rem] w-[10rem]">
                {[96, 56, 16].map((y) => (
                    <g key={y} fill="#0272ad" stroke="#fff" strokeWidth="3">
                        <path d={`M6 ${y + 8}v34c0 8 24 14 54 14s54-6 54-14V${y + 8}`} />
                        <ellipse cx="60" cy={y + 8} rx="54" ry="14" />
                    </g>
                ))}
            </svg>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[18%] right-[2%] block w-[15rem] rotate-2 p-3 font-mono text-[0.9375rem] leading-7">
                <b className="block border-b-2 border-[#0a1a2a] pb-1">plants</b>
                <span className="block border-b border-[#c2d0db]">1 rose</span>
                <span className="block border-b border-[#c2d0db]">2 jasmine</span>
                <span className="block">3 fern</span>
            </span>
            <SceneTag className="bottom-[5%] left-[20%] -rotate-2">Read only, never changed</SceneTag>
        </>
    );
}
