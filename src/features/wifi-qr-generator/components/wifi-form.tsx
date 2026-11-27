'use client';

import { WifiConfig } from '../types';
import { ENCRYPTION_OPTIONS } from '../constants';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { WifiHigh, Eye, EyeSlash } from '@phosphor-icons/react/dist/ssr';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface WifiFormProps {
    wifi: WifiConfig;
    onChange: (updates: Partial<WifiConfig>) => void;
}

export function WifiForm({ wifi, onChange }: WifiFormProps) {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <div className="space-y-6">
            {/* SSID */}
            <div className="space-y-2">
                <Label htmlFor="wifi-ssid">Network Name (SSID)</Label>
                <div className="relative">
                    <WifiHigh className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"  weight="duotone"/>
                    <Input
                        id="wifi-ssid"
                        value={wifi.ssid}
                        onChange={(e) => onChange({ ssid: e.target.value })}
                        placeholder="Enter WiFi network name"
                        maxLength={32}
                        autoComplete="off"
                        className="pl-10"
                    />
                </div>
            </div>

            {/* Encryption Type */}
            <div className="space-y-2">
                <Label id="wifi-security-label">Security Type</Label>
                <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="wifi-security-label">
                    {ENCRYPTION_OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={wifi.encryption === option.value}
                            onClick={() => onChange(
                                option.value === 'nopass'
                                    ? { encryption: option.value, password: '' }
                                    : { encryption: option.value }
                            )}
                            className={cn(
                                "px-3 py-2 text-sm rounded-md border transition-all",
                                wifi.encryption === option.value
                                    ? "border-primary-600 bg-primary-50 text-primary-700 font-medium"
                                    : "border-gray-200 hover:border-gray-300"
                            )}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Password */}
            {wifi.encryption !== 'nopass' && (
                <div className="space-y-2">
                    <Label htmlFor="wifi-password">Password</Label>
                    <div className="relative">
                        <Input
                            id="wifi-password"
                            type={showPassword ? 'text' : 'password'}
                            value={wifi.password}
                            onChange={(e) => onChange({ password: e.target.value })}
                            placeholder="Enter WiFi password"
                            maxLength={63}
                            autoComplete="off"
                            className="pr-10"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            {showPassword ? (
                                <EyeSlash className="h-4 w-4"  weight="duotone"/>
                            ) : (
                                <Eye className="h-4 w-4"  weight="duotone"/>
                            )}
                        </button>
                    </div>
                </div>
            )}

            {/* Hidden Network */}
            <div className="flex items-center gap-3 rounded-lg border border-gray-200 p-4">
                <input
                    type="checkbox"
                    id="wifi-hidden"
                    checked={wifi.hidden}
                    onChange={(e) => onChange({ hidden: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <div>
                    <Label htmlFor="wifi-hidden" className="cursor-pointer">Hidden Network</Label>
                    <p className="text-xs text-gray-500 mt-0.5">
                        Enable if the network doesn&apos;t broadcast its SSID.
                    </p>
                </div>
            </div>
        </div>
    );
}
