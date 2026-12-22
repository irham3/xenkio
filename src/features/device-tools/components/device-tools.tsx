'use client';

import { useState, useSyncExternalStore } from 'react';
import { Choices } from '@/components/tools/spread';
import { AdbPanel } from './adb-panel';
import { FastbootPanel } from './fastboot-panel';

const MODES = [
    { value: 'adb', label: 'ADB (device is running)' },
    { value: 'fastboot', label: 'Fastboot (bootloader)' },
] as const;

const never = () => () => undefined;

export function DeviceTools() {
    const [mode, setMode] = useState<(typeof MODES)[number]['value']>('adb');
    const supported = useSyncExternalStore(
        never,
        () => 'usb' in navigator,
        () => true,
    );

    if (!supported) {
        return (
            <p role="alert" className="text-lg font-medium text-ink">
                This browser has no WebUSB, so it cannot reach a device. Open this page in Chrome or Edge on a computer.
            </p>
        );
    }

    return (
        <div className="spread">
            <div className="spread-bar">
                <Choices legend="Connection type" name="device-mode" value={mode} options={MODES} onChange={setMode} />
                <p className="py-2 text-[0.9375rem] text-pretty text-gray-600">
                    Chrome and Edge only. The browser talks to the device over the cable, and nothing from it leaves
                    this computer.
                </p>
            </div>
            <div className="spread-pages">{mode === 'adb' ? <AdbPanel /> : <FastbootPanel />}</div>
        </div>
    );
}
