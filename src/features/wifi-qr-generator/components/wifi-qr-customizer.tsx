'use client';

import { WifiQRConfig } from '../types';
import { Label } from '@/components/ui/label';

const LEVELS: WifiQRConfig['level'][] = ['L', 'M', 'Q', 'H'];

interface WifiQrCustomizerProps {
    config: WifiQRConfig;
    onChange: (updates: Partial<WifiQRConfig>) => void;
}

export function WifiQrCustomizer({ config, onChange }: WifiQrCustomizerProps) {
    return (
        <div className="space-y-6">
            {/* Colors */}
            <div className="space-y-4">
                <h3 className="text-sm font-medium text-gray-900">Colors</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="wifi-fgColor" className="text-xs">Foreground</Label>
                        <div className="flex gap-2">
                            <input
                                id="wifi-fgColor"
                                type="color"
                                value={config.fgColor}
                                onChange={(e) => onChange({ fgColor: e.target.value })}
                                className="h-8 w-8 rounded border p-0.5"
                            />
                            <input
                                type="text"
                                aria-label="Foreground color hex"
                                value={config.fgColor}
                                onChange={(e) => onChange({ fgColor: e.target.value })}
                                className="flex-1 rounded-md border border-gray-300 px-2 py-1 text-xs uppercase"
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="wifi-bgColor" className="text-xs">Background</Label>
                        <div className="flex gap-2">
                            <input
                                id="wifi-bgColor"
                                type="color"
                                value={config.bgColor}
                                onChange={(e) => onChange({ bgColor: e.target.value })}
                                className="h-8 w-8 rounded border p-0.5"
                            />
                            <input
                                type="text"
                                aria-label="Background color hex"
                                value={config.bgColor}
                                onChange={(e) => onChange({ bgColor: e.target.value })}
                                className="flex-1 rounded-md border border-gray-300 px-2 py-1 text-xs uppercase"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Error Correction */}
            <div className="space-y-2 pt-4 border-t border-gray-100">
                <Label htmlFor="wifi-qr-level">Error Correction Level</Label>
                <select
                    id="wifi-qr-level"
                    value={config.level}
                    onChange={(e) => {
                        const level = LEVELS.find((l) => l === e.target.value);
                        if (level) onChange({ level });
                    }}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                >
                    <option value="L">Low (7%)</option>
                    <option value="M">Medium (15%)</option>
                    <option value="Q">Quartile (25%)</option>
                    <option value="H">High (30%)</option>
                </select>
                <p className="text-xs text-gray-500">
                    Higher levels make the QR code more resilient to damage or distortion.
                </p>
            </div>
        </div>
    );
}
