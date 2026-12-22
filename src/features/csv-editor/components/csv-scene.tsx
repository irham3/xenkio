import { SceneTag } from '@/components/tools/start-scene';

/** Rows in a grid with one cell being edited, and a query over them. */
export function CsvScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[6%] left-[2%] grid w-[90%] -rotate-2 grid-cols-3 gap-px border border-[#7f97a8] bg-[#7f97a8] text-[0.9375rem] text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                {['name', 'city', 'total', 'Ana', 'Jakarta', '120', 'Budi', 'Bogor', '85', 'Citra', 'Depok', '42'].map(
                    (cell, index) => (
                        <span
                            key={index}
                            className={
                                index < 3
                                    ? 'bg-[#cfe6f5] px-3 py-2 font-semibold'
                                    : index === 7
                                      ? 'bg-[#ffe08a] px-3 py-2 font-semibold'
                                      : 'bg-white px-3 py-2'
                            }
                        >
                            {cell}
                        </span>
                    ),
                )}
            </span>
            <span className="theme-fixed absolute right-[0%] bottom-[6%] z-10 block rotate-2 bg-[#0a1a2a] p-4 font-mono text-[0.9375rem] leading-6 whitespace-pre text-white shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                {'SELECT city, sum(total)\nFROM orders GROUP BY city'}
            </span>
            <SceneTag className="bottom-[1%] left-[1%] -rotate-3">Edit, clean, query</SceneTag>
        </>
    );
}
