import { Adb, AdbDaemonTransport } from '@yume-chan/adb';
import AdbWebCredentialStore from '@yume-chan/adb-credential-web';
import { AdbDaemonWebUsbDeviceManager } from '@yume-chan/adb-daemon-webusb';
import { ReadableStream as AdbReadableStream } from '@yume-chan/stream-extra';
import { batteryLevel } from './parse';

const APK_PATH = '/data/local/tmp/xenkio-install.apk';

const PROPERTIES: [label: string, key: string][] = [
    ['Maker', 'ro.product.manufacturer'],
    ['Model', 'ro.product.model'],
    ['Codename', 'ro.product.device'],
    ['Android', 'ro.build.version.release'],
    ['API level', 'ro.build.version.sdk'],
    ['Security patch', 'ro.build.version.security_patch'],
    ['Build', 'ro.build.display.id'],
    ['Processor type', 'ro.product.cpu.abi'],
    ['Bootloader locked', 'ro.boot.flash.locked'],
];

/** Asks the browser for a device and authenticates; the phone shows its own "allow debugging" prompt. */
export async function connectAdb(): Promise<Adb | null> {
    const device = await AdbDaemonWebUsbDeviceManager.BROWSER?.requestDevice();
    if (!device) return null;
    const connection = await device.connect();
    const transport = await AdbDaemonTransport.authenticate({
        serial: device.serial,
        connection,
        credentialStore: new AdbWebCredentialStore('Xenkio'),
    });
    return new Adb(transport);
}

export async function deviceInfo(adb: Adb): Promise<[string, string][]> {
    const rows: [string, string][] = [['Serial', adb.serial]];
    for (const [label, key] of PROPERTIES) {
        const value = await adb.getProp(key);
        if (!value) continue;
        rows.push([label, key === 'ro.boot.flash.locked' ? (value === '1' ? 'Yes' : 'No') : value]);
    }
    const level = batteryLevel(await adb.subprocess.noneProtocol.spawnWaitText(['dumpsys', 'battery']));
    if (level !== null) rows.push(['Battery', `${level}%`]);
    return rows;
}

/** Runs a shell command and reports its output as it arrives. `stop` ends commands that never do. */
export async function runCommand(adb: Adb, command: string, onText: (text: string) => void) {
    const process = await adb.subprocess.noneProtocol.spawn(command);
    const reader = process.output.getReader();
    const decoder = new TextDecoder();
    const done = (async () => {
        for (;;) {
            const { value, done: finished } = await reader.read();
            if (finished) return;
            onText(decoder.decode(value, { stream: true }));
        }
    })();
    return { done, stop: () => void process.kill() };
}

export async function pushFile(adb: Adb, file: Blob, target: string): Promise<void> {
    const sync = await adb.sync();
    try {
        const reader = file.stream().getReader();
        await sync.write({
            filename: target,
            file: new AdbReadableStream<Uint8Array>({
                async pull(controller) {
                    const { value, done } = await reader.read();
                    if (done) controller.close();
                    else controller.enqueue(value);
                },
            }),
        });
    } finally {
        await sync.dispose();
    }
}

export async function pullFile(adb: Adb, path: string): Promise<Blob> {
    const sync = await adb.sync();
    try {
        const reader = sync.read(path).getReader();
        const parts: Uint8Array<ArrayBuffer>[] = [];
        for (;;) {
            const { value, done } = await reader.read();
            if (done) return new Blob(parts);
            parts.push(new Uint8Array(value));
        }
    } finally {
        await sync.dispose();
    }
}

/** Pushes the APK to the device, installs it with the package manager and removes the copy. */
export async function installApk(adb: Adb, apk: Blob): Promise<void> {
    await pushFile(adb, apk, APK_PATH);
    try {
        const result = await adb.subprocess.noneProtocol.spawnWaitText(['pm', 'install', '-r', APK_PATH]);
        if (!/\bSuccess\b/.test(result)) throw new Error(result.trim() || 'The package manager refused the file.');
    } finally {
        await adb.rm(APK_PATH, { force: true });
    }
}

export async function screenshot(adb: Adb): Promise<Blob> {
    const png = await adb.subprocess.noneProtocol.spawnWait(['screencap', '-p']);
    if (png[0] !== 0x89 || png[1] !== 0x50) throw new Error('The device did not return a picture.');
    return new Blob([new Uint8Array(png)], { type: 'image/png' });
}
