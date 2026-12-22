import { SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { Choices } from '@/components/tools/spread';
import { Slider } from '@/components/ui/slider';
import { ConversionOptions, ImageFormat } from '../types';

const FORMATS: ImageFormat[] = ['jpg', 'png'];
const PRINT_SCALE = 300 / 72;

interface ConversionControlsProps {
    options: ConversionOptions;
    onChange: (options: ConversionOptions) => void;
    disabled?: boolean;
    onConvert: () => void;
    isProcessing: boolean;
    /** Files waiting to be converted with the current settings. */
    fileCount: number;
}

export function ConversionControls({
    options,
    onChange,
    disabled,
    onConvert,
    isProcessing,
    fileCount,
}: ConversionControlsProps) {
    const handleFormatChange = (value: ImageFormat) => {
        onChange({ ...options, format: value });
    };

    const handleScaleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        onChange({ ...options, scale: parseFloat(e.target.value) });
    };

    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <Choices<ImageFormat>
                    legend="Output format"
                    showLegend
                    name="pdf-to-image-format"
                    options={FORMATS.map((format) => ({ value: format, label: format.toUpperCase(), disabled }))}
                    value={options.format}
                    onChange={handleFormatChange}
                />
                <p className="text-[0.9375rem] text-gray-600">
                    {options.format === 'jpg' ? 'Smaller files, best for photos' : 'Lossless, best for text'}
                </p>
            </div>

            {options.format !== 'png' && (
                <div className="space-y-3">
                    <p className="flex items-center justify-between font-medium text-ink">
                        <span id="image-quality-label">Image quality</span>
                        <span className="tabular-nums">{Math.round(options.quality * 100)}%</span>
                    </p>
                    <Slider
                        aria-labelledby="image-quality-label"
                        disabled={disabled}
                        value={[options.quality]}
                        onValueChange={([value]) => onChange({ ...options, quality: value })}
                        max={1}
                        min={0.1}
                        step={0.1}
                    />
                </div>
            )}

            <div className="space-y-2">
                <label htmlFor="resolution" className="block font-medium text-ink">
                    Resolution (DPI)
                </label>
                <select
                    id="resolution"
                    disabled={disabled}
                    value={options.scale.toString()}
                    onChange={handleScaleChange}
                    className="field w-full cursor-pointer"
                >
                    <option value="1">Standard (72 DPI)</option>
                    <option value="1.5">High (108 DPI)</option>
                    <option value="2">Pro (144 DPI)</option>
                    <option value="3">Ultra (216 DPI)</option>
                    <option value={PRINT_SCALE}>Print (300 DPI)</option>
                </select>
            </div>

            <div className="space-y-2">
                <label htmlFor="page-range" className="block font-medium text-ink">
                    Pages
                </label>
                <input
                    id="page-range"
                    type="text"
                    inputMode="text"
                    disabled={disabled}
                    value={options.pageRange}
                    onChange={(e) => onChange({ ...options, pageRange: e.target.value })}
                    placeholder="All pages"
                    aria-describedby="page-range-help"
                    className="field w-full"
                />
                <p id="page-range-help" className="text-[0.9375rem] text-gray-600">
                    Leave empty for every page, or enter 1-3, 5
                </p>
            </div>

            <button
                type="button"
                className="btn-primary min-h-12 w-full"
                onClick={onConvert}
                disabled={isProcessing || fileCount === 0}
            >
                {isProcessing && <SpinnerGap weight="bold" className="size-5 animate-spin" aria-hidden="true" />}
                {isProcessing ? 'Converting' : fileCount === 1 ? 'Convert 1 file' : `Convert ${fileCount} files`}
            </button>
        </div>
    );
}
