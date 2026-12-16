import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ConversionOptions, ImageFormat } from '../types';
import { CaretDown, SpinnerGap, ArrowsClockwise } from '@phosphor-icons/react/dist/ssr';
import { Slider } from '@/components/ui/slider';

interface ImageSettingsProps {
    options: ConversionOptions;
    onOptionsChange: (options: ConversionOptions) => void;
    isProcessing: boolean;
    onConvert: () => void;
    onReset: () => void;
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

export function ImageSettings({
    options,
    onOptionsChange,
    isProcessing,
    onConvert,
    onReset,
    hasImages,
}: ImageSettingsProps) {
    const handleFormatChange = (value: string) => {
        const match = FORMAT_OPTIONS.find((f) => f.value === value);
        if (match) onOptionsChange({ ...options, targetFormat: match.value });
    };

    return (
        <div className="panel h-fit space-y-6 p-6 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
            <StepHeading step={2}>Conversion settings</StepHeading>

            <div className="space-y-2">
                <Label htmlFor="convert-format">Target format</Label>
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
                    <div className="flex justify-between">
                        <Label id="convert-quality-label">
                            {options.targetFormat === 'svg' ? 'Detail level' : 'Quality'}
                        </Label>
                        <span className="text-xs text-gray-600 font-medium">{Math.round(options.quality * 100)}%</span>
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
                        <p className="text-xs text-gray-600">Higher detail uses more colors</p>
                    )}
                </div>
            )}

            {(options.targetFormat === 'jpeg' || options.targetFormat === 'bmp' || options.targetFormat === 'gif') && (
                <p className="text-xs text-gray-600">Transparent areas are filled with white</p>
            )}
            {(options.targetFormat === 'avif' || options.targetFormat === 'jxl') && (
                <>
                    <DownloadRows ids={[options.targetFormat]} compact />
                    <p className="text-xs text-gray-600">
                        {options.targetFormat === 'avif'
                            ? 'Large photos can take a while to encode'
                            : 'Not every browser or app can open JPEG XL yet'}
                    </p>
                </>
            )}
            {options.targetFormat === 'ico' && (
                <p className="text-xs text-gray-600">Images larger than 256px are scaled down to fit</p>
            )}

            <div className="pt-4 space-y-3">
                <Button className="w-full" onClick={onConvert} disabled={!hasImages || isProcessing}>
                    {isProcessing ? (
                        <>
                            <SpinnerGap weight="bold" className="mr-2 h-4 w-4 animate-spin" />
                            Converting...
                        </>
                    ) : (
                        <>
                            <ArrowsClockwise className="mr-2 h-4 w-4" weight="bold" />
                            Convert images
                        </>
                    )}
                </Button>

                <Button variant="outline" className="w-full" onClick={onReset} disabled={!hasImages && !isProcessing}>
                    Reset all
                </Button>
            </div>
        </div>
    );
}
