import { MapPin } from '@phosphor-icons/react/dist/ssr';
import { Snap } from '@/components/tools/start-scene';

const FIELDS = ['Camera', 'Lens', 'Date taken', 'Exposure', 'GPS position'];

/** A print and the luggage label of facts that travel inside its file. */
export function ExifViewerScene() {
    return (
        <>
            <Snap className="top-[12%] left-0 w-[58%] -rotate-6" photoClassName="object-top" />
            <span className="theme-fixed absolute top-[8%] right-[2%] block w-[48%] rotate-3 bg-[#ffe08a] px-4 py-3 text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <i className="mx-auto mb-2 block size-3.5 rounded-full bg-[#0a1a2a]" />
                {FIELDS.map((field) => (
                    <span key={field} className="flex items-center gap-2 border-t border-[#0a1a2a]/25 py-2">
                        <span className="text-[0.9375rem] font-semibold">{field}</span>
                        {field === 'GPS position' && <MapPin aria-hidden="true" weight="fill" className="size-4" />}
                    </span>
                ))}
            </span>
        </>
    );
}
