import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { SceneTag, Snap } from '@/components/tools/start-scene';

export interface FormatPair {
    from: string;
    to: string;
}

/** The same photo saved under another format: the pair of this page, or a few of the formats on offer. */
export function ImageConverterScene({ pair }: { pair?: FormatPair }) {
    return (
        <>
            <Snap
                className="top-[4%] left-0 w-[52%] -rotate-4"
                caption={<span>photo.{(pair?.from ?? 'png').toLowerCase()}</span>}
            />
            <ArrowRight weight="bold" className="absolute top-[10%] right-[24%] size-14 rotate-45 text-[#0a1a2a]" />
            <Snap
                className="right-0 bottom-[2%] w-[52%] rotate-3"
                tape="blue"
                caption={<span>photo.{(pair?.to ?? 'jpg').toLowerCase()}</span>}
            />
            {pair ? (
                <SceneTag className="bottom-0 left-[6%] -rotate-3 text-2xl">
                    {pair.from} to {pair.to}
                </SceneTag>
            ) : (
                <SceneTag className="bottom-0 left-0 -rotate-3">WebP, AVIF, ICO</SceneTag>
            )}
        </>
    );
}
