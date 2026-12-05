import { Stamp } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { FORMATS, POSITIONS, type NumberFormat, type NumberPosition, type Stamps } from '../lib/stamps';

const field =
    'h-10 rounded-full border border-gray-300 bg-white px-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/30';

interface StampsDialogProps {
    stamps: Stamps;
    onChange: (stamps: Stamps) => void;
}

/** Page numbers and a watermark, put on every page when the file is saved. */
export function StampsDialog({ stamps, onChange }: StampsDialogProps) {
    const { numbers, watermark } = stamps;
    const setNumbers = (patch: Partial<Stamps['numbers']>) =>
        onChange({ ...stamps, numbers: { ...numbers, ...patch } });
    const setMark = (patch: Partial<Stamps['watermark']>) =>
        onChange({ ...stamps, watermark: { ...watermark, ...patch } });
    const active = numbers.on || watermark.on;
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant={active ? 'default' : 'ghost'}
                    size="icon"
                    className="size-10"
                    aria-label="Page numbers and watermark"
                    title="Page numbers and watermark"
                >
                    <Stamp className="size-5" weight="duotone" />
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Page numbers and watermark</DialogTitle>
                    <DialogDescription>
                        Added to every page when you download. The page shows a preview.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-6 text-sm text-gray-700">
                    <fieldset className="space-y-3">
                        <label className="flex items-center gap-2.5 font-medium text-ink">
                            <input
                                type="checkbox"
                                className="size-5 accent-primary"
                                checked={numbers.on}
                                onChange={(e) => setNumbers({ on: e.target.checked })}
                            />
                            Page numbers
                        </label>
                        {numbers.on && (
                            <div className="grid grid-cols-2 gap-3">
                                <label className="space-y-1">
                                    <span>Position</span>
                                    <select
                                        className={`${field} w-full`}
                                        value={numbers.position}
                                        onChange={(e) => setNumbers({ position: e.target.value as NumberPosition })}
                                    >
                                        {POSITIONS.map((p) => (
                                            <option key={p.value} value={p.value}>
                                                {p.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="space-y-1">
                                    <span>Format</span>
                                    <select
                                        className={`${field} w-full`}
                                        value={numbers.format}
                                        onChange={(e) => setNumbers({ format: e.target.value as NumberFormat })}
                                    >
                                        {FORMATS.map((f) => (
                                            <option key={f.value} value={f.value}>
                                                {f.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="space-y-1">
                                    <span>Start at</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={9999}
                                        className={`${field} w-full`}
                                        value={numbers.start}
                                        onChange={(e) =>
                                            setNumbers({ start: Math.max(0, Math.round(Number(e.target.value) || 0)) })
                                        }
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span>Size</span>
                                    <input
                                        type="number"
                                        min={6}
                                        max={48}
                                        className={`${field} w-full`}
                                        value={numbers.size}
                                        onChange={(e) =>
                                            setNumbers({
                                                size: Math.min(48, Math.max(6, Number(e.target.value) || 10)),
                                            })
                                        }
                                    />
                                </label>
                            </div>
                        )}
                    </fieldset>
                    <fieldset className="space-y-3">
                        <label className="flex items-center gap-2.5 font-medium text-ink">
                            <input
                                type="checkbox"
                                className="size-5 accent-primary"
                                checked={watermark.on}
                                onChange={(e) => setMark({ on: e.target.checked })}
                            />
                            Watermark
                        </label>
                        {watermark.on && (
                            <div className="grid grid-cols-2 gap-3">
                                <label className="col-span-2 space-y-1">
                                    <span>Text</span>
                                    <input
                                        type="text"
                                        maxLength={40}
                                        className={`${field} w-full`}
                                        value={watermark.text}
                                        onChange={(e) => setMark({ text: e.target.value })}
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span>Size</span>
                                    <input
                                        type="number"
                                        min={16}
                                        max={160}
                                        className={`${field} w-full`}
                                        value={watermark.size}
                                        onChange={(e) =>
                                            setMark({ size: Math.min(160, Math.max(16, Number(e.target.value) || 64)) })
                                        }
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span>Strength: {Math.round(watermark.opacity * 100)}%</span>
                                    <input
                                        type="range"
                                        min={5}
                                        max={60}
                                        className="h-10 w-full accent-primary"
                                        value={Math.round(watermark.opacity * 100)}
                                        onChange={(e) => setMark({ opacity: Number(e.target.value) / 100 })}
                                    />
                                </label>
                            </div>
                        )}
                    </fieldset>
                </div>
            </DialogContent>
        </Dialog>
    );
}
