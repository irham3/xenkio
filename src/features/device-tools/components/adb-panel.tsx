'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import type { Adb } from '@yume-chan/adb';
import { Leaf } from '@/components/tools/spread';
import { save } from '@/lib/batch-download';
import { connectAdb, deviceInfo, installApk, pullFile, pushFile, runCommand, screenshot } from '../lib/adb';
import { baseName, connectionError, remoteTarget } from '../lib/parse';
import { DevicePicture } from './device-picture';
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
            <>
                <Leaf title="Plug in and connect">
                    <ol className="list-decimal space-y-2 pl-6 text-lg text-ink">
                        <li>
                            On the device, turn on <strong>USB debugging</strong> in Developer options
                        </li>
                        <li>Plug it in with a data cable, then connect here</li>
                        <li>Accept the debugging prompt on the device screen</li>
                    </ol>
                    <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => void connect()}
                        className="btn-primary self-start"
                    >
                        Connect over ADB
                    </button>
                    <Status busy={busy} message={message} />
                </Leaf>
                <Leaf title="What you can do then">
                    <p className="text-gray-600">
                        Read device information, run shell commands, install APKs, copy files and take screenshots
                    </p>
                    <DevicePicture bootloader={false} />
                </Leaf>
            </>
        );
    }

    return (
        <>
            <Leaf title="Device">
                <dl className="divide-y divide-dashed divide-gray-300">
                    {info.map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-3 py-2">
                            <dt className="text-gray-600">{label}</dt>
                            <dd className="text-right font-medium break-all text-ink">{value}</dd>
                        </div>
                    ))}
                </dl>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                    {(
                        [
                            ['Restart', ''],
                            ['Restart to bootloader', 'bootloader'],
                            ['Restart to recovery', 'recovery'],
                        ] as const
                    ).map(([label, mode]) => (
                        <button
                            key={label}
                            type="button"
                            disabled={busy !== null}
                            onClick={() => void run('Restarting…', async () => void (await adb.power.reboot(mode)))}
                            className="link-action"
                        >
                            {label}
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={() => {
                            void adb.close();
                            forget();
                        }}
                        className="link-action"
                    >
                        Disconnect
                    </button>
                </div>
                <Status busy={busy} message={message} />

                <h3 className="mt-4 text-xl font-semibold text-ink">Files and apps</h3>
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
                <Field label="Copy to this path on the device" hint="End with a slash to keep the file's name">
                    {(id) => (
                        <input
                            id={id}
                            value={pushTo}
                            onChange={(event) => setPushTo(event.target.value)}
                            spellCheck={false}
                            className={`${inputClass} font-mono`}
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
                            className={`${inputClass} font-mono`}
                        />
                    )}
                </Field>
                <button
                    type="button"
                    disabled={busy !== null || !pullFrom.startsWith('/')}
                    onClick={() =>
                        void run(`Copying ${baseName(pullFrom)}…`, async () => {
                            save(await pullFile(adb, pullFrom), baseName(pullFrom));
                        })
                    }
                    className="btn-secondary self-start"
                >
                    Save to this computer
                </button>
            </Leaf>

            <Leaf title="Shell">
                <form onSubmit={(event) => void submitCommand(event)} className="space-y-3">
                    <Field label="Shell command" hint="Commands run on the device and can delete data there">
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
                    <div className="flex gap-3">
                        <button type="submit" disabled={!command.trim() || stop !== null} className="btn-primary">
                            Run
                        </button>
                        {stop && (
                            <button type="button" onClick={stop} className="btn-secondary">
                                Stop
                            </button>
                        )}
                    </div>
                </form>
                <pre aria-label="Command output" tabIndex={0} className="ruled whitespace-pre-wrap">
                    {output}
                </pre>
                <button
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
                    className="btn-secondary self-start"
                >
                    Take a screenshot
                </button>
                {shot && (
                    <div className="space-y-2">
                        <Image
                            src={shot.url}
                            width={shot.width}
                            height={shot.height}
                            unoptimized
                            alt="Screenshot of the connected device"
                            className="h-auto max-h-[32rem] w-auto shadow-md"
                        />
                        <button type="button" onClick={() => save(shot.blob, 'screenshot.png')} className="link-action">
                            Save PNG
                        </button>
                    </div>
                )}
            </Leaf>
        </>
    );
}
