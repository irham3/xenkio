import type { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { DeviceToolsClient } from './client';

export const metadata: Metadata = {
    title: 'ADB and Fastboot in the Browser for Android',
    description:
        'Run ADB and Fastboot from Chrome or Edge over USB: device info, shell, install APKs, copy files, screenshots and flashing your own images.',
    keywords: ['web adb', 'fastboot online', 'install apk from browser', 'webusb adb', 'flash boot image'],
    alternates: { canonical: '/tools/adb-fastboot' },
};

export default function AdbFastbootPage() {
    return (
        <ToolPage
            slug="adb-fastboot"
            name="ADB and Fastboot"
            category="DeveloperApplication"
            description={metadata.description ?? undefined}
            features={[
                'Device information, shell commands and screenshots over ADB',
                'Install APKs and copy files to and from the device',
                'Read bootloader variables and flash your own image with Fastboot',
                'Chrome or Edge with WebUSB; nothing leaves your computer',
            ]}
            tool={<DeviceToolsClient />}
        >
            <ToolGuide
                title="How do ADB and Fastboot work here?"
                summary="Chrome and Edge can talk to a USB device after you pick it from their list. This page speaks the ADB and Fastboot protocols over that cable, so no platform tools need to be installed."
                questions={[
                    {
                        question: 'The device does not show up in the list. Why?',
                        answer: 'Use a data cable, not a charge-only one. Close Android Studio and run "adb kill-server", since only one program can hold the device. On Windows a WinUSB driver may be needed, and on Linux a udev rule.',
                    },
                    {
                        question: 'Can it unlock my bootloader?',
                        answer: 'No. It never unlocks a bootloader and does not get around any lock from the maker or carrier. A locked bootloader will refuse to be flashed.',
                    },
                    {
                        question: 'Where do firmware images come from?',
                        answer: 'From you. The page downloads no firmware. Get images from the maker of your device and check they are for your exact model.',
                    },
                    {
                        question: 'What is stored?',
                        answer: 'The key the device remembers this browser by is kept in this browser. Clear the site data to remove it, and revoke debugging authorisations on the device to stop trusting it.',
                    },
                ]}
            />
        </ToolPage>
    );
}
