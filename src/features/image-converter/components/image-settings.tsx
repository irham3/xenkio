import { DownloadRows } from '@/components/tools/download-rows';
import { ConversionOptions, ImageFormat } from '../types';
import { CaretDown, SpinnerGap, ArrowsClockwise } from '@phosphor-icons/react/dist/ssr';
import { Slider } from '@/components/ui/slider';

interface ImageSettingsProps {
    options: ConversionOptions;
    onOptionsChange: (options: ConversionOptions) => void;
    isProcessing: boolean;
    onConvert: () => void;
    hasImages: boolean;
}

const FORMAT_OPTIONS: { value: ImageFormat; label: string }[] = [
    { value: 'jpeg', label: 'JPG / JPEG' },
    { value: 'png', label: 'PNG' },
    { value: 'webp', label: 'WebP' },
    { value: 'avif', label: 'AVIF' },
    { value: 'jxl', label: 'JPEG XL' },
    { value: 'bmp', label: 'BMP' },
    { value: 'ico', label: 'ICO' },
    { value: 'svg', label: 'SVG (vector trace)' },
    { value: 'gif', label: 'GIF' },
    { value: 'tiff', label: 'TIFF' },
];

export function ImageSettings({ options, onOptionsChange, isProcessing, onConvert, hasImages }: ImageSettingsProps) {
    const handleFormatChange = (value: string) => {
        const match = FORMAT_OPTIONS.find((f) => f.value === value);
        if (match) onOptionsChange({ ...options, targetFormat: match.value });
    };

    return (
        <div className="min-w-0 space-y-6">
            <h2 className="text-xl font-semibold text-ink">Conversion settings</h2>

            <div className="space-y-2">
                <label htmlFor="convert-format" className="block font-medium text-ink">
                    Target format
                </label>
                <div className="relative">
                    <select
                        id="convert-format"
                        value={options.targetFormat}
                        onChange={(e) => handleFormatChange(e.target.value)}
                        className="field appearance-none pr-9"
                    >
                        {FORMAT_OPTIONS.map((f) => (
                            <option key={f.value} value={f.value}>
                                {f.label}
                            </option>
                        ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-600">
                        <CaretDown className="size-4" weight="bold" aria-hidden="true" />
                    </div>
                </div>
            </div>

            {(options.targetFormat === 'jpeg' ||
                options.targetFormat === 'webp' ||
                options.targetFormat === 'avif' ||
                options.targetFormat === 'jxl' ||
                options.targetFormat === 'gif' ||
                options.targetFormat === 'svg') && (
                <div className="space-y-4 pt-2">
                    <div className="flex justify-between gap-3 text-ink">
                        <span id="convert-quality-label" className="font-medium">
                            {options.targetFormat === 'svg' ? 'Detail level' : 'Quality'}
                        </span>
                        <span className="tabular-nums">{Math.round(options.quality * 100)}%</span>
                    </div>
                    <Slider
                        aria-labelledby="convert-quality-label"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={[options.quality]}
                        onValueChange={([v]) => onOptionsChange({ ...options, quality: v })}
                    />
                    {options.targetFormat === 'svg' && (
                        <p className="text-[0.9375rem] text-gray-600">Higher detail uses more colors</p>
                    )}
                </div>
            )}

            {(options.targetFormat === 'jpeg' || options.targetFormat === 'bmp' || options.targetFormat === 'gif') && (
                <p className="text-[0.9375rem] text-gray-600">Transparent areas are filled with white</p>
            )}
            {(options.targetFormat === 'avif' || options.targetFormat === 'jxl') && (
                <>
                    <DownloadRows ids={[options.targetFormat]} compact />
                    <p className="text-[0.9375rem] text-gray-600">
                        {options.targetFormat === 'avif'
                            ? 'Large photos can take a while to encode'
                            : 'Not every browser or app can open JPEG XL yet'}
                    </p>
                </>
            )}
            {options.targetFormat === 'ico' && (
                <p className="text-[0.9375rem] text-gray-600">Images larger than 256px are scaled down to fit</p>
            )}

            <div>
                <button type="button" className="btn-primary" onClick={onConvert} disabled={!hasImages || isProcessing}>
                    {isProcessing ? (
                        <>
                            <SpinnerGap weight="bold" className="size-4 animate-spin" />
                            Converting…
                        </>
                    ) : (
                        <>
                            <ArrowsClockwise className="size-4" weight="bold" />
                            Convert images
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
