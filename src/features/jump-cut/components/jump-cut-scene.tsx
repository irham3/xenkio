import { Scissors } from '@phosphor-icons/react/dist/ssr';
import { SceneTag, Wave } from '@/components/tools/start-scene';

const silent = (index: number) => (index >= 6 && index < 10) || (index >= 15 && index < 19);

/** A sound wave with its pauses marked, and below it the shorter wave with those pauses gone. */
export function JumpCutScene() {
    return (
        <>
            <Wave className="top-[8%] left-0 w-full" muted={silent} />
            <span className="absolute top-[6%] left-[25%] h-[40%] w-[17%] border-2 border-dashed border-[#0a1a2a]" />
            <span className="absolute top-[6%] left-[62.5%] h-[40%] w-[17%] border-2 border-dashed border-[#0a1a2a]" />
            <Scissors weight="bold" className="absolute top-[48%] left-[29%] size-9 -rotate-90 text-[#0a1a2a]" />
            <Scissors weight="bold" className="absolute top-[48%] left-[66.5%] size-9 -rotate-90 text-[#0a1a2a]" />
            <Wave className="bottom-[2%] left-[17%] w-[66%]" color="#0272ad" />
            <SceneTag className="right-0 bottom-0 rotate-4">Pauses cut out</SceneTag>
        </>
    );
}
