import { SceneTag } from '@/components/tools/start-scene';

/** A photographed note with its lines boxed, and the same lines as text you can copy. */
export function ImageToTextScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[5%] left-[2%] block w-[62%] -rotate-4 bg-[#ffe08a] px-5 py-6 font-serif text-[1.5rem] leading-loose text-[#0a1a2a] italic shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <span className="block border-2 border-[#0272ad] px-2">Buy milk</span>
                <span className="mt-2 block border-2 border-[#0272ad] px-2">Call the bank</span>
                <span className="mt-2 block border-2 border-[#0272ad] px-2">Post the parcel</span>
            </span>
            <span className="theme-fixed absolute right-[2%] bottom-[5%] block w-[52%] rotate-3 bg-white px-4 py-4 font-mono text-[0.9375rem] leading-relaxed text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                Buy milk
                <br />
                Call the bank
                <br />
                Post the parcel
                <i className="ml-0.5 inline-block h-4 w-0.5 bg-[#0a1a2a] align-middle" />
            </span>
            <SceneTag className="top-[3%] right-[4%] rotate-3">Copy it</SceneTag>
        </>
    );
}
