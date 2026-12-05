import { Label } from '@/components/ui/label';
import { ConversionOptions, ImageFormat } from '../types';
import { Sliders, DownloadSimple, SpinnerGap, ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const FORMATS: ImageFormat[] = ['jpg', 'png'];
const PRINT_SCALE = 300 / 72;

interface ConversionControlsProps {
    options: ConversionOptions;
    onChange: (options: ConversionOptions) => void;
    disabled?: boolean;
    onConvert: () => void;
    isProcessing: boolean;
    progress?: number;
    converted?: boolean;
}

export function ConversionControls({
    options,
    onChange,
    disabled,
    onConvert,
    isProcessing,
    progress = 0,
    converted = false,
}: ConversionControlsProps) {
    const handleFormatChange = (value: ImageFormat) => {
        onChange({ ...options, format: value });
    };

    const handleQualityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onChange({ ...options, quality: parseFloat(e.target.value) });
    };

    const handleScaleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        onChange({ ...options, scale: parseFloat(e.target.value) });
    };

    return (
        <div className="panel space-y-6 p-5">
            <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
                <Sliders className="w-5 h-5 text-brand" weight="duotone" />
                <h2 className="font-semibold text-ink">Conversion settings</h2>
            </div>

            <div className="space-y-6">
                {/* Format Selection */}
                <div className="space-y-3">
                    <Label className="text-xs font-semibold text-gray-600">Output format</Label>
                    <div className="flex gap-1 rounded-full bg-washi-deep p-1">
                        {FORMATS.map((fmt) => (
                            <button
                                key={fmt}
                                type="button"
                                disabled={disabled}
                                aria-pressed={options.format === fmt}
                                onClick={() => handleFormatChange(fmt)}
                                className="min-h-11 flex-1 rounded-full text-sm font-medium text-gray-700 transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                            >
                                {fmt}
                            </button>
                        ))}
                    </div>
                    {/* Format Description */}
                    <p className="text-xs text-gray-600">
                        {options.format === 'jpg' ? 'Smaller files, best for photos' : 'Lossless, best for text'}
                    </p>
                </div>

                {/* Quality Slider (JPG only) */}
                <div className={cn('space-y-3 transition-opacity duration-200', options.format === 'png' && 'hidden')}>
                    <div className="flex justify-between items-center">
                        <Label htmlFor="image-quality" className="text-xs font-semibold text-gray-600">
                            Image quality
                        </Label>
                        <span className="font-mono text-xs text-ink">{Math.round(options.quality * 100)}%</span>
                    </div>
                    <div className="pt-2">
                        <input
                            id="image-quality"
                            type="range"
                            disabled={disabled || options.format === 'png'}
                            value={options.quality}
                            onChange={handleQualityChange}
                            max={1}
                            min={0.1}
                            step={0.1}
                            className="h-11 w-full cursor-pointer accent-primary"
                        />
                    </div>
                </div>

                {/* Resolution Selection */}
                <div className="space-y-3">
                    <Label htmlFor="resolution" className="text-xs font-semibold text-gray-600">
                        Resolution (DPI)
                    </Label>
                    <div className="relative">
                        <select
                            id="resolution"
                            disabled={disabled}
                            value={options.scale.toString()}
                            onChange={handleScaleChange}
                            className="field cursor-pointer appearance-none pr-8 text-sm"
                        >
                            <option value="1">Standard (72 DPI)</option>
                            <option value="1.5">High (108 DPI)</option>
                            <option value="2">Pro (144 DPI)</option>
                            <option value="3">Ultra (216 DPI)</option>
                            <option value={PRINT_SCALE}>Print (300 DPI)</option>
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-600">
                            <svg
                                width="10"
                                height="6"
                                viewBox="0 0 10 6"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <path
                                    d="M1 1L5 5L9 1"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Page Selection */}
                <div className="space-y-3">
                    <Label htmlFor="page-range" className="text-xs font-semibold text-gray-600">
                        Pages
                    </Label>
                    <input
                        id="page-range"
                        type="text"
                        inputMode="text"
                        disabled={disabled}
                        value={options.pageRange}
                        onChange={(e) => onChange({ ...options, pageRange: e.target.value })}
                        placeholder="All pages"
                        aria-describedby="page-range-help"
                        className="field text-sm"
                    />
                    <p id="page-range-help" className="text-xs text-gray-600">
                        Leave empty for every page, or enter 1-3, 5
                    </p>
                </div>

                {/* Action Button */}
                <div className="pt-4 border-t border-gray-200 space-y-3">
                    <Button className="h-12 w-full text-base" size="lg" onClick={onConvert} disabled={isProcessing}>
                        {isProcessing ? (
                            <>
                                <SpinnerGap className="mr-2 h-5 w-5 animate-spin" />
                                {progress > 0 ? `Converting ${progress}%` : 'Processing...'}
                            </>
                        ) : converted ? (
                            <>
                                <ArrowCounterClockwise className="mr-2 h-5 w-5" weight="duotone" />
                                Convert again
                            </>
                        ) : (
                            <>
                                <DownloadSimple className="mr-2 h-5 w-5" weight="duotone" />
                                Convert PDF
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
