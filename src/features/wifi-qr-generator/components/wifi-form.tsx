'use client';

import { WifiConfig } from '../types';
import { ENCRYPTION_OPTIONS } from '../constants';
import { useId, useState } from 'react';
import { Choices } from '@/components/tools/spread';
import { CheckRow } from '@/features/box-shadow/components/css-sheet';

interface WifiFormProps {
    wifi: WifiConfig;
    onChange: (updates: Partial<WifiConfig>) => void;
}

export function WifiForm({ wifi, onChange }: WifiFormProps) {
    const [showPassword, setShowPassword] = useState(false);

    const groupName = useId();

    return (
        <div className="space-y-5">
            <label className="block space-y-1">
                <span className="text-ink">Network name (SSID)</span>
                <input
                    id="wifi-ssid"
                    value={wifi.ssid}
                    onChange={(e) => onChange({ ssid: e.target.value })}
                    placeholder="Enter WiFi network name"
                    maxLength={32}
                    autoComplete="off"
                    className="field"
                />
            </label>

            <Choices
                legend="Security type"
                showLegend
                name={groupName}
                value={wifi.encryption}
                options={ENCRYPTION_OPTIONS}
                onChange={(encryption) =>
                    onChange(encryption === 'nopass' ? { encryption, password: '' } : { encryption })
                }
            />

            {wifi.encryption !== 'nopass' && (
                <div className="space-y-1">
                    <label htmlFor="wifi-password" className="block text-ink">
                        Password
                    </label>
                    <div className="flex items-center gap-4">
                        <input
                            id="wifi-password"
                            type={showPassword ? 'text' : 'password'}
                            value={wifi.password}
                            onChange={(e) => onChange({ password: e.target.value })}
                            placeholder="Enter WiFi password"
                            maxLength={63}
                            autoComplete="off"
                            className="field"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="link-action shrink-0"
                        >
                            {showPassword ? 'Hide' : 'Show'}
                        </button>
                    </div>
                </div>
            )}

            <div>
                <CheckRow label="Hidden network" checked={wifi.hidden} onChange={(hidden) => onChange({ hidden })} />
                <p className="text-gray-600">For networks that don&apos;t broadcast their name</p>
            </div>
        </div>
    );
}
