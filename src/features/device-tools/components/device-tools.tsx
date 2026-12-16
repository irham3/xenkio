'use client';

import { useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { AdbPanel } from './adb-panel';
import { FastbootPanel } from './fastboot-panel';

const MODES = [
    { id: 'adb', label: 'ADB (device is running)' },
    { id: 'fastboot', label: 'Fastboot (bootloader)' },
] as const;

const never = () => () => undefined;

export function DeviceTools() {
    const [mode, setMode] = useState<(typeof MODES)[number]['id']>('adb');
    const supported = useSyncExternalStore(
        never,
        () => 'usb' in navigator,
        () => true,
    );

    return (
        <div className="mx-auto w-full max-w-[74rem] space-y-5 px-4 py-8 sm:px-8">
            <p className="text-sm text-gray-600">
                Works only in Chromium browsers with WebUSB, such as Chrome and Edge. The browser talks to the device
                over the cable, and nothing from it leaves this computer.
            </p>
            {!supported ? (
                <p role="alert" className="panel p-5 font-medium text-ink">
                    This browser has no WebUSB, so it cannot reach a device. Open this page in Chrome or Edge on a
                    computer.
                </p>
            ) : (
                <>
                    <div role="group" aria-label="Connection type" className="flex flex-wrap gap-2">
                        {MODES.map(({ id, label }) => (
                            <Button
                                key={id}
                                type="button"
                                variant={mode === id ? 'default' : 'outline'}
                                aria-pressed={mode === id}
                                onClick={() => setMode(id)}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                    {mode === 'adb' ? <AdbPanel /> : <FastbootPanel />}
                </>
            )}
        </div>
    );
}
