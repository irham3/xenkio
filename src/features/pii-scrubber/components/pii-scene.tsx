import { SceneTag } from '@/components/tools/start-scene';

/** A contact card with its email, phone and card number boxed out. */
export function PiiScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[2%] left-[4%] flex w-[88%] -rotate-3 flex-col gap-3 p-4 text-[1.125rem]">
                <b className="text-[1.25rem]">Booking form</b>
                {[
                    ['Email', 'w-44'],
                    ['Phone', 'w-32'],
                    ['Card', 'w-52'],
                ].map(([label, width]) => (
                    <span key={label} className="flex items-center gap-3 border-b border-[#c2d0db] pb-2">
                        <span className="w-16">{label}</span>
                        <i className={`block h-6 bg-black ${width}`} />
                    </span>
                ))}
            </span>
            <SceneTag className="right-[3%] bottom-0 rotate-3">Found and painted over</SceneTag>
        </>
    );
}
