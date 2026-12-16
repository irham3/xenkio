'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import type { Adb } from '@yume-chan/adb';
import { Button } from '@/components/ui/button';
import { save } from '@/lib/batch-download';
import { connectAdb, deviceInfo, installApk, pullFile, pushFile, runCommand, screenshot } from '../lib/adb';
import { baseName, connectionError, remoteTarget } from '../lib/parse';
import { Field, FilePick, inputClass, Status, type Message } from './fields';

/** Old output is dropped past this, so a chatty command cannot fill the page's memory. */
const OUTPUT_LIMIT = 100_000;

export function AdbPanel() {
    const [adb, setAdb] = useState<Adb | null>(null);
    const [info, setInfo] = useState<[string, string][]>([]);
    const [busy, setBusy] = useState<string | null>(null);
    const [message, setMessage] = useState<Message | null>(null);
    const [command, setCommand] = useState('');
    const [output, setOutput] = useState('');
    const [stop, setStop] = useState<(() => void) | null>(null);
    const [pushTo, setPushTo] = useState('/sdcard/Download/');
    const [pullFrom, setPullFrom] = useState('');
    const [shot, setShot] = useState<{ blob: Blob; url: string; width: number; height: number } | null>(null);
    const current = useRef<Adb | null>(null);

    useEffect(() => () => void current.current?.close(), []);
    useEffect(() => () => void (shot && URL.revokeObjectURL(shot.url)), [shot]);

    const run = useCallback(async (label: string, task: () => Promise<string | void>) => {
        setBusy(label);
        setMessage(null);
        try {
            const text = await task();
            if (text) setMessage({ text, failed: false });
        } catch (error) {
            setMessage({ text: connectionError(error), failed: true });
        } finally {
            setBusy(null);
        }
    }, []);

    const forget = () => {
        current.current = null;
        setAdb(null);
        setInfo([]);
        setShot(null);
    };

    const connect = () =>
        run('Waiting for the device. Accept the debugging prompt on its screen.', async () => {
            const next = await connectAdb();
            if (!next) return 'No device was chosen.';
            current.current = next;
            setAdb(next);
            void next.disconnected.then(() => {
                if (current.current === next) forget();
            });
            setInfo(await deviceInfo(next));
        });

    const submitCommand = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!adb || !command.trim() || stop) return;
        const append = (text: string) => setOutput((previous) => (previous + text).slice(-OUTPUT_LIMIT));
        append(`$ ${command}\n`);
        try {
            const job = await runCommand(adb, command, append);
            setStop(() => job.stop);
            await job.done;
        } catch (error) {
            append(`${connectionError(error)}\n`);
        } finally {
            setStop(null);
        }
    };

    if (!adb) {
        return (
            <div className="panel space-y-3 p-5 text-sm text-gray-600">
                <p>
                    On the device, turn on <strong className="text-ink">USB debugging</strong> in Developer options,
                    then plug it in with a data cable.
                </p>
                <Button type="button" size="lg" disabled={busy !== null} onClick={() => void connect()}>
                    Connect over ADB
                </Button>
                <Status busy={busy} message={message} />
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <div className="panel space-y-4 p-5">
                <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                    {info.map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-3 border-b border-gray-100 pb-1">
                            <dt className="text-gray-600">{label}</dt>
                            <dd className="break-all text-right font-medium text-ink">{value}</dd>
                        </div>
                    ))}
                </dl>
                <div className="flex flex-wrap gap-2">
                    {(
                        [
                            ['Restart', ''],
                            ['Restart to bootloader', 'bootloader'],
                            ['Restart to recovery', 'recovery'],
                        ] as const
                    ).map(([label, mode]) => (
                        <Button
                            key={label}
                            type="button"
                            variant="outline"
                            disabled={busy !== null}
                            onClick={() => void run('Restarting…', async () => void (await adb.power.reboot(mode)))}
                        >
                            {label}
                        </Button>
                    ))}
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                            void adb.close();
                            forget();
                        }}
                    >
                        Disconnect
                    </Button>
                </div>
                <Status busy={busy} message={message} />
            </div>

            <form onSubmit={(event) => void submitCommand(event)} className="panel space-y-3 p-5">
                <Field label="Shell command" hint="Commands run on the device and can delete data there.">
                    {(id) => (
                        <input
                            id={id}
                            value={command}
                            onChange={(event) => setCommand(event.target.value)}
                            placeholder="pm list packages -3"
                            autoCapitalize="off"
                            spellCheck={false}
                            className={`${inputClass} font-mono`}
                        />
                    )}
                </Field>
                <div className="flex gap-2">
                    <Button type="submit" disabled={!command.trim() || stop !== null}>
                        Run
                    </Button>
                    {stop && (
                        <Button type="button" variant="outline" onClick={stop}>
                            Stop
                        </Button>
                    )}
                </div>
                {output && (
                    <pre
                        aria-label="Command output"
                        tabIndex={0}
                        className="max-h-80 overflow-auto rounded-xl border border-gray-200 p-3 font-mono text-xs whitespace-pre-wrap text-ink"
                    >
                        {output}
                    </pre>
                )}
            </form>

            <div className="panel space-y-4 p-5">
                <FilePick
                    label="Install an APK"
                    accept=".apk"
                    disabled={busy !== null}
                    onPick={(file) =>
                        void run(`Installing ${file.name}…`, async () => {
                            await installApk(adb, file);
                            return `${file.name} is installed.`;
                        })
                    }
                />
                <Field label="Copy to this path on the device" hint="End with a slash to keep the file's name.">
                    {(id) => (
                        <input
                            id={id}
                            value={pushTo}
                            onChange={(event) => setPushTo(event.target.value)}
                            spellCheck={false}
                            className={inputClass}
                        />
                    )}
                </Field>
                <FilePick
                    label="Choose a file to copy to the device"
                    disabled={busy !== null || !pushTo.startsWith('/')}
                    onPick={(file) =>
                        void run(`Copying ${file.name}…`, async () => {
                            const target = remoteTarget(pushTo, file.name);
                            await pushFile(adb, file, target);
                            return `Copied to ${target}.`;
                        })
                    }
                />
                <Field label="Copy from this path on the device">
                    {(id) => (
                        <input
                            id={id}
                            value={pullFrom}
                            onChange={(event) => setPullFrom(event.target.value)}
                            placeholder="/sdcard/Download/notes.txt"
                            spellCheck={false}
                            className={inputClass}
                        />
                    )}
                </Field>
                <Button
                    type="button"
                    variant="outline"
                    disabled={busy !== null || !pullFrom.startsWith('/')}
                    onClick={() =>
                        void run(`Copying ${baseName(pullFrom)}…`, async () => {
                            save(await pullFile(adb, pullFrom), baseName(pullFrom));
                        })
                    }
                >
                    Save to this computer
                </Button>
            </div>

            <div className="panel space-y-3 p-5">
                <Button
                    type="button"
                    disabled={busy !== null}
                    onClick={() =>
                        void run('Taking a screenshot…', async () => {
                            const blob = await screenshot(adb);
                            const bitmap = await createImageBitmap(blob);
                            const { width, height } = bitmap;
                            bitmap.close();
                            setShot({ blob, url: URL.createObjectURL(blob), width, height });
                        })
                    }
                >
                    Take a screenshot
                </Button>
                {shot && (
                    <div className="space-y-2">
                        <Image
                            src={shot.url}
                            width={shot.width}
                            height={shot.height}
                            unoptimized
                            alt="Screenshot of the connected device"
                            className="h-auto max-h-[32rem] w-auto"
                        />
                        <Button type="button" variant="outline" onClick={() => save(shot.blob, 'screenshot.png')}>
                            Save PNG
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
