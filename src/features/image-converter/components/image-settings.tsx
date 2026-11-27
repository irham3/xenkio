import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { ConversionOptions, ImageFormat } from "../types"
import { SpinnerGap, ArrowsClockwise } from '@phosphor-icons/react/dist/ssr';

interface ImageSettingsProps {
    options: ConversionOptions
    onOptionsChange: (options: ConversionOptions) => void
    isProcessing: boolean
    onConvert: () => void
    onReset: () => void
    hasImages: boolean
}

const FORMAT_OPTIONS: { value: ImageFormat; label: string }[] = [
    { value: "jpeg", label: "JPG / JPEG" },
    { value: "png", label: "PNG" },
    { value: "webp", label: "WebP" },
    { value: "avif", label: "AVIF" },
    { value: "bmp", label: "BMP" },
    { value: "ico", label: "ICO" },
    { value: "svg", label: "SVG (Vector Trace)" },
    { value: "gif", label: "GIF" },
    { value: "tiff", label: "TIFF" },
]

export function ImageSettings({
    options,
    onOptionsChange,
    isProcessing,
    onConvert,
    onReset,
    hasImages
}: ImageSettingsProps) {
    const handleFormatChange = (value: string) => {
        const match = FORMAT_OPTIONS.find((f) => f.value === value)
        if (match) onOptionsChange({ ...options, targetFormat: match.value })
    }

    return (
        <div className="space-y-6 bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-fit sticky top-24">
            <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">Conversion Settings</h3>
                <p className="text-sm text-gray-500">Configure your output format</p>
            </div>

            <div className="space-y-2">
                <Label htmlFor="convert-format">Target Format</Label>
                <div className="relative">
                    <select
                        id="convert-format"
                        value={options.targetFormat}
                        onChange={(e) => handleFormatChange(e.target.value)}
                        className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 appearance-none"
                    >
                        {FORMAT_OPTIONS.map((f) => (
                            <option key={f.value} value={f.value}>{f.label}</option>
                        ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                    </div>
                </div>
            </div>

            {
                (options.targetFormat === 'jpeg' || options.targetFormat === 'webp' || options.targetFormat === 'avif' || options.targetFormat === 'gif' || options.targetFormat === 'svg') && (
                    <div className="space-y-4 pt-2">
                        <div className="flex justify-between">
                            <Label htmlFor="convert-quality">{options.targetFormat === 'svg' ? 'Detail Level' : 'Quality'}</Label>
                            <span className="text-xs text-gray-500 font-medium">
                                {Math.round(options.quality * 100)}%
                            </span>
                        </div>
                        <input
                            id="convert-quality"
                            type="range"
                            min="0.1"
                            max="1"
                            step="0.05"
                            value={options.quality}
                            onChange={(e) => onOptionsChange({ ...options, quality: parseFloat(e.target.value) })}
                            className="w-full h-2 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-primary-600"
                        />
                        <p className="text-xs text-gray-400">
                            {options.targetFormat === 'svg'
                                ? 'Higher detail increases color count for richer vectors.'
                                : 'Lower quality reduces file size significantly.'}
                        </p>
                    </div>
                )
            }

            {(options.targetFormat === 'jpeg' || options.targetFormat === 'bmp' || options.targetFormat === 'gif') && (
                <p className="text-xs text-gray-500">Transparent areas are filled with white.</p>
            )}
            {options.targetFormat === 'ico' && (
                <p className="text-xs text-gray-500">Images larger than 256px are scaled down to fit.</p>
            )}

            <div className="pt-4 space-y-3">
                <Button
                    className="w-full h-11"
                    onClick={onConvert}
                    disabled={!hasImages || isProcessing}
                >
                    {isProcessing ? (
                        <>
                            <SpinnerGap className="mr-2 h-4 w-4 animate-spin" />
                            Converting...
                        </>
                    ) : (
                        <>
                            <ArrowsClockwise className="mr-2 h-4 w-4"  weight="duotone"/>
                            Convert Images
                        </>
                    )}
                </Button>

                <Button
                    variant="outline"
                    className="w-full"
                    onClick={onReset}
                    disabled={!hasImages && !isProcessing}
                >
                    Reset All
                </Button>
            </div>
        </div >
    )
}
