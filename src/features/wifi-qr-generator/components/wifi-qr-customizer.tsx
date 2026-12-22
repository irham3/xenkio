'use client';

import { WifiQRConfig } from '../types';
import { ColorText, Group } from '@/features/box-shadow/components/css-sheet';

const LEVELS: WifiQRConfig['level'][] = ['L', 'M', 'Q', 'H'];

interface WifiQrCustomizerProps {
    config: WifiQRConfig;
    onChange: (updates: Partial<WifiQRConfig>) => void;
}

export function WifiQrCustomizer({ config, onChange }: WifiQrCustomizerProps) {
    return (
        <Group title="Code">
            <div className="grid gap-4 sm:grid-cols-2">
                <ColorText
                    id="wifi-fgColor"
                    label="Foreground"
                    value={config.fgColor}
                    onChange={(fgColor) => onChange({ fgColor })}
                />
                <ColorText
                    id="wifi-bgColor"
                    label="Background"
                    value={config.bgColor}
                    onChange={(bgColor) => onChange({ bgColor })}
                />
            </div>
            <label className="block space-y-1">
                <span className="text-ink">Error correction level</span>
                <select
                    id="wifi-qr-level"
                    value={config.level}
                    onChange={(e) => {
                        const level = LEVELS.find((l) => l === e.target.value);
                        if (level) onChange({ level });
                    }}
                    className="field"
                >
                    <option value="L">Low (7%)</option>
                    <option value="M">Medium (15%)</option>
                    <option value="Q">Quartile (25%)</option>
                    <option value="H">High (30%)</option>
                </select>
            </label>
            <p className="text-gray-600">Higher levels survive more damage</p>
        </Group>
    );
}
