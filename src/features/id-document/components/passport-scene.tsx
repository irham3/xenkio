import { User } from '@phosphor-icons/react/dist/ssr';
import { SceneTag } from '@/components/tools/start-scene';

/** A specimen passport data page with its two code lines marked. */
export function PassportScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[2%] left-[3%] flex w-[94%] -rotate-2 flex-col gap-2 p-3">
                <b className="text-[1.0625rem]">Passport, specimen</b>
                <span className="flex gap-4">
                    <span className="grid h-20 w-16 place-items-end justify-center overflow-hidden bg-[#c9dbe8] text-[#4d6477]">
                        <User className="size-14" weight="fill" />
                    </span>
                    <span className="flex flex-1 flex-col gap-3 pt-2">
                        <i className="block h-1 bg-[#c2d0db] w-3/5" />
                        <i className="block h-1 bg-[#c2d0db] w-4/5" />
                        <i className="block h-1 bg-[#c2d0db] w-2/5" />
                        <i className="block h-1 bg-[#c2d0db] w-3/5" />
                    </span>
                </span>
                <span className="block border-2 border-dashed border-[#0272ad] bg-[#eaf6fd] px-2 py-1 font-mono text-[0.875rem] leading-6 whitespace-pre">
                    {'P<UTOSAMPLE<<ANNA<<<<<<<<<<<<\nL898902C36UTO7408122F1204159'}
                </span>
            </span>
            <SceneTag className="right-[5%] bottom-0 rotate-2">Reads the two code lines</SceneTag>
        </>
    );
}
