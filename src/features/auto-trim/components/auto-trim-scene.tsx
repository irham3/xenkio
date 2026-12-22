import { FilmStrip, SceneTag, Snap } from '@/components/tools/start-scene';

/** A long film with the parts worth keeping marked, and the short video made from them. */
export function AutoTrimScene() {
    return (
        <>
            <FilmStrip className="top-[6%] left-[-2%] w-[104%]" frames={6} />
            <span className="absolute top-[34%] left-0 h-3 w-full bg-[#c2d0db]">
                <i className="absolute inset-y-0 left-[12%] w-[18%] bg-[#486f17]" />
                <i className="absolute inset-y-0 left-[46%] w-[12%] bg-[#486f17]" />
                <i className="absolute inset-y-0 left-[74%] w-[20%] bg-[#486f17]" />
            </span>
            <Snap className="bottom-[2%] left-[26%] w-[48%] rotate-3" tape="blue" photoClassName="scale-125" />
            <SceneTag className="right-0 bottom-[14%] rotate-4">Best parts kept</SceneTag>
        </>
    );
}
