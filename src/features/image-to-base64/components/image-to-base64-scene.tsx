import { Snap } from '@/components/tools/start-scene';

/** A photo on one side, and the text it turns into on the other. */
export function ImageToBase64Scene() {
    return (
        <>
            <Snap className="top-[6%] left-0 w-[54%] -rotate-4" photoClassName="object-top" caption="photo.jpg" />
            <span className="theme-fixed absolute right-0 bottom-[6%] block w-[60%] rotate-3 bg-[#0a1a2a] p-4 font-mono text-[0.8125rem] leading-relaxed break-all text-white shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <span className="text-[#ffe08a]">data:image/jpeg;base64,</span>
                /9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQ
            </span>
        </>
    );
}
