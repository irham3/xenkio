/** A formula written by hand on squared paper, and the LaTeX it is read as. */
export function MathOcrScene() {
    return (
        <>
            <span
                className="theme-fixed absolute top-[8%] left-[4%] block w-[74%] -rotate-3 bg-white px-6 py-8 text-center font-serif text-[2.5rem] text-[#0a1a2a] italic shadow-[0_8px_18px_rgb(10_40_70/0.28)]"
                style={{
                    backgroundImage:
                        'linear-gradient(#dbe6ee 1px, transparent 1px), linear-gradient(90deg, #dbe6ee 1px, transparent 1px)',
                    backgroundSize: '22px 22px',
                }}
            >
                <span className="border-2 border-dashed border-[#0272ad] px-3 py-1">
                    E = mc<sup>2</sup>
                </span>
            </span>
            <span className="theme-fixed absolute right-[3%] bottom-[10%] block rotate-3 bg-[#0a1a2a] px-6 py-5 font-mono text-[1.25rem] text-white shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <span className="block text-[0.9375rem] text-[#ffe08a]">LaTeX</span>E = mc^{'{2}'}
            </span>
        </>
    );
}
