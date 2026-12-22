/** An open ZIP folder with its files coming out. */
export function ZipScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[10%] left-[8%] -rotate-10 flex h-[9rem] w-[7rem] flex-col gap-2 p-3">
                <b className="text-[0.875rem]">contract.pdf</b>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
            </span>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[2%] left-[36%] flex h-[9rem] w-[7rem] flex-col gap-2 p-3">
                <b className="text-[0.875rem]">orders.csv</b>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
            </span>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[11%] left-[64%] rotate-10 flex h-[9rem] w-[7rem] flex-col gap-2 p-3">
                <b className="text-[0.875rem]">notes.txt</b>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
            </span>
            <span className="theme-fixed absolute bottom-[4%] left-[10%] z-10 block h-[10rem] w-[80%] bg-[#f0c657] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <i className="absolute -top-5 left-0 block h-5 w-28 bg-[#f0c657]" />
                <span className="absolute inset-y-0 left-8 flex flex-col justify-evenly">
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((tooth) => (
                        <i
                            key={tooth}
                            className={
                                tooth % 2 ? 'ml-2.5 block h-2 w-2.5 bg-[#0a1a2a]' : 'block h-2 w-2.5 bg-[#0a1a2a]'
                            }
                        />
                    ))}
                </span>
                <b className="absolute right-4 bottom-3 text-[1.25rem] text-[#0a1a2a]">garden.zip</b>
            </span>
        </>
    );
}
