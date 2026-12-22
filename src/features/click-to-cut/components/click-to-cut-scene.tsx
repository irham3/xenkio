import { Cursor } from '@phosphor-icons/react/dist/ssr';
import { SAMPLE_CUTOUT, SceneTag, Snap } from '@/components/tools/start-scene';

/** A pointer on the astronaut, who is now outlined in yellow while the rest of the photo is dimmed. */
export function ClickToCutScene() {
    return (
        <>
            <Snap
                className="top-[5%] left-[17%] w-[66%] md:left-[7%] md:w-[86%] rotate-2"
                tape="blue"
                photoClassName="object-top brightness-[0.45]"
            >
                <picture className="contents">
                    <img
                        src={SAMPLE_CUTOUT}
                        alt=""
                        decoding="async"
                        className="absolute inset-0 size-full object-cover object-top"
                        style={{
                            filter: 'drop-shadow(2px 0 0 #ffd84d) drop-shadow(-2px 0 0 #ffd84d) drop-shadow(0 2px 0 #ffd84d) drop-shadow(0 -2px 0 #ffd84d)',
                        }}
                    />
                </picture>
                <Cursor
                    aria-hidden="true"
                    weight="fill"
                    className="absolute top-[42%] left-[54%] size-14 text-white drop-shadow-[0_3px_4px_rgb(0_0_0/0.6)]"
                />
            </Snap>
            <SceneTag className="bottom-[3%] left-[3%] -rotate-3">One click picks the whole thing</SceneTag>
        </>
    );
}
