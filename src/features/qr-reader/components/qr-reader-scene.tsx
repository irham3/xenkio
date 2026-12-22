import { SceneTag } from '@/components/tools/start-scene';

const CELLS = [
    '111011010111',
    '101001100101',
    '111010011111',
    '000110101000',
    '110101110110',
    '011010001011',
    '101111010101',
    '000101101110',
    '111001011001',
    '101010110111',
    '111011001010',
].join('');

/** A printed code inside the four corners of a scanner, and the address it holds. */
export function QrReaderScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[10%] left-[24%] grid aspect-square w-[52%] -rotate-3 grid-cols-12 bg-white p-5 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                {Array.from(CELLS, (cell, index) => (
                    <i key={index} className={cell === '1' ? 'bg-[#0a1a2a]' : undefined} />
                ))}
            </span>
            <span className="absolute top-[2%] left-[16%] size-12 border-t-[6px] border-l-[6px] border-[#0272ad]" />
            <span className="absolute top-[2%] right-[16%] size-12 border-t-[6px] border-r-[6px] border-[#0272ad]" />
            <span className="absolute bottom-[14%] left-[16%] size-12 border-b-[6px] border-l-[6px] border-[#0272ad]" />
            <span className="absolute right-[16%] bottom-[14%] size-12 border-r-[6px] border-b-[6px] border-[#0272ad]" />
            <SceneTag className="bottom-0 left-[26%] rotate-2">https://example.com</SceneTag>
        </>
    );
}
