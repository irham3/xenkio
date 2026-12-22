import { ArrowBendLeftDown } from '@phosphor-icons/react/dist/ssr';
import { SceneTag } from '@/components/tools/start-scene';

/** A drawn face with shut eyes, and a strip of open eyes from a second shot about to go on it. */
export function FixClosedEyesScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[6%] left-[6%] block w-[44%] md:left-[3%] md:w-[56%] -rotate-4 bg-white p-4 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <svg viewBox="0 0 100 100" className="block w-full" fill="none" stroke="#0a1a2a" strokeLinecap="round">
                    <circle cx="50" cy="50" r="45" fill="#9fd4f2" strokeWidth="2.5" />
                    <path d="M27 43 q8 7 16 0 M57 43 q8 7 16 0" strokeWidth="3.5" />
                    <path d="M33 67 Q50 79 67 67" strokeWidth="3.5" />
                </svg>
            </span>
            <span className="theme-fixed absolute top-[37%] right-[2%] block w-[48%] rotate-5 bg-[#ffe08a] p-2 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <svg viewBox="0 0 100 34" className="block w-full bg-[#9fd4f2]" stroke="#0a1a2a">
                    {[28, 72].map((x) => (
                        <g key={x}>
                            <ellipse cx={x} cy="17" rx="13" ry="9" fill="#fff" strokeWidth="2" />
                            <circle cx={x} cy="17" r="5" fill="#0a1a2a" />
                        </g>
                    ))}
                </svg>
            </span>
            <ArrowBendLeftDown
                aria-hidden="true"
                weight="bold"
                className="absolute top-[14%] right-[20%] size-16 text-ink"
            />
            <SceneTag className="right-[4%] bottom-[9%] -rotate-2">Eyes from your other shot</SceneTag>
        </>
    );
}
