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
                <h3 className="text-sm font-semibold text-ink">Colors</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="wifi-fgColor" className="text-xs">
                            Foreground
                        </Label>
                        <div className="flex gap-2">
                            <input
                                id="wifi-fgColor"
                                type="color"
                                value={config.fgColor}
                                onChange={(e) => onChange({ fgColor: e.target.value })}
                                className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-gray-300 bg-surface p-1"
                            />
                            <input
                                type="text"
                                aria-label="Foreground color hex"
                                value={config.fgColor}
                                onChange={(e) => onChange({ fgColor: e.target.value })}
                                className="field min-w-0 flex-1 font-mono text-sm"
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="wifi-bgColor" className="text-xs">
                            Background
                        </Label>
                        <div className="flex gap-2">
                            <input
                                id="wifi-bgColor"
                                type="color"
                                value={config.bgColor}
                                onChange={(e) => onChange({ bgColor: e.target.value })}
                                className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-gray-300 bg-surface p-1"
                            />
                            <input
                                type="text"
                                aria-label="Background color hex"
                                value={config.bgColor}
                                onChange={(e) => onChange({ bgColor: e.target.value })}
                                className="field min-w-0 flex-1 font-mono text-sm"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Error Correction */}
            <div className="space-y-2 pt-4 border-t border-gray-200">
                <Label htmlFor="wifi-qr-level">Error correction level</Label>
                <select
                    id="wifi-qr-level"
                    value={config.level}
                    onChange={(e) => {
                        const level = LEVELS.find((l) => l === e.target.value);
                        if (level) onChange({ level });
                    }}
                    className="field text-sm"
                >
                    <option value="L">Low (7%)</option>
                    <option value="M">Medium (15%)</option>
                    <option value="Q">Quartile (25%)</option>
                    <option value="H">High (30%)</option>
                </select>
                <p className="text-xs text-gray-600">Higher levels survive more damage</p>
            </div>
        </div>
    );
}
