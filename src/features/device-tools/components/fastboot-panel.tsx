'use client';

import { useCallback, useState } from 'react';
import type { FastbootDevice } from 'android-fastboot';
import { Leaf } from '@/components/tools/spread';
import { connectionError, flashPhrase, isPartitionName, parseVariables, type Variable } from '../lib/parse';
import { DevicePicture } from './device-picture';
import { Field, fileClass, inputClass, Status, type Message } from './fields';

export function FastbootPanel() {
    const [device, setDevice] = useState<FastbootDevice | null>(null);
    const [variables, setVariables] = useState<Variable[]>([]);
    const [busy, setBusy] = useState<string | null>(null);
    const [message, setMessage] = useState<Message | null>(null);
    const [partition, setPartition] = useState('');
    const [image, setImage] = useState<File | null>(null);
    const [typed, setTyped] = useState('');
    const [progress, setProgress] = useState<number | null>(null);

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

    const readVariables = async (target: FastbootDevice) => {
        const { text } = await target.runCommand('getvar:all');
        setVariables(parseVariables(text));
    };

    const connect = () =>
        run('Connecting…', async () => {
            const { FastbootDevice } = await import('android-fastboot');
            const next = new FastbootDevice();
            await next.connect();
            setDevice(next);
            await readVariables(next);
        });

    const forget = () => {
        void device?.device?.close();
        setDevice(null);
        setVariables([]);
        setTyped('');
    };

    const valid = isPartitionName(partition);
    const confirmed = valid && image !== null && typed === flashPhrase(partition);

    const flash = () => {
        if (!device || !image || !confirmed) return;
        setTyped('');
        void run(`Writing ${image.name} to ${partition}. Do not unplug the device.`, async () => {
            setProgress(0);
            try {
                await device.flashBlob(partition, image, setProgress);
            } finally {
                setProgress(null);
            }
            return `${image.name} was written to ${partition}.`;
        });
    };

    if (!device) {
        return (
            <>
                <Leaf title="Plug in and connect">
                    <ol className="list-decimal space-y-2 pl-6 text-lg text-ink">
                        <li>Restart the device into its bootloader, usually by holding volume down while it starts</li>
                        <li>Plug it in with a data cable, then connect here</li>
                    </ol>
                    <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => void connect()}
                        className="btn-primary self-start"
                    >
                        Connect over Fastboot
                    </button>
                    <Status busy={busy} message={message} />
                </Leaf>
                <Leaf title="What you can do then">
                    <p className="text-gray-600">Read bootloader variables and write your own image to a partition</p>
                    <DevicePicture bootloader />
                </Leaf>
            </>
        );
    }

    return (
        <>
            <Leaf title="Bootloader">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                    {(
                        [
                            ['Restart', ''],
                            ['Restart to bootloader', 'bootloader'],
                            ['Restart to recovery', 'recovery'],
                        ] as const
                    ).map(([label, target]) => (
                        <button
                            key={label}
                            type="button"
                            disabled={busy !== null}
                            onClick={() =>
                                void run('Restarting…', async () => {
                                    await device.reboot(target);
                                    forget();
                                })
                            }
                            className="link-action"
                        >
                            {label}
                        </button>
                    ))}
                    <button type="button" disabled={busy !== null} onClick={forget} className="link-action">
                        Disconnect
                    </button>
                </div>
                <Status busy={busy} message={message} />
                {progress !== null && (
                    <progress className="w-full" max={1} value={progress} aria-label="Flash progress" />
                )}
                <table className="w-full text-left text-[0.9375rem]">
                    <caption className="pb-2 text-left text-xl font-semibold text-ink">
                        Bootloader variables ({variables.length})
                    </caption>
                    <tbody className="block max-h-[28rem] overflow-auto">
                        {variables.map(({ name, value }) => (
                            <tr key={name} className="flex justify-between gap-3 border-b border-gray-200 py-1.5">
                                <th scope="row" className="font-normal break-all text-gray-600">
                                    {name}
                                </th>
                                <td className="text-right font-mono break-all text-ink">{value}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Leaf>

            <Leaf title="Flash a partition">
                <div role="alert" className="bg-error-50 px-4 py-3 text-ink">
                    <p>
                        <strong className="text-error-600">Flashing can brick the device or wipe its data.</strong> A
                        wrong or damaged image, the wrong partition, a locked bootloader or a pulled cable can leave it
                        unable to start, and may void the warranty. Back up first. Use only an image made for exactly
                        this device.
                    </p>
                </div>
                <Field
                    label="Partition"
                    hint="For example boot or vendor_boot. On a device with two slots, the current slot is written."
                >
                    {(id) => (
                        <input
                            id={id}
                            value={partition}
                            onChange={(event) => {
                                setPartition(event.target.value.trim());
                                setTyped('');
                            }}
                            autoCapitalize="off"
                            spellCheck={false}
                            className={`${inputClass} font-mono`}
                        />
                    )}
                </Field>
                <Field label="Image file from this computer">
                    {(id) => (
                        <input
                            id={id}
                            type="file"
                            accept=".img,.bin"
                            className={fileClass}
                            onChange={(event) => {
                                setImage(event.target.files?.[0] ?? null);
                                setTyped('');
                            }}
                        />
                    )}
                </Field>
                {valid && image && (
                    <Field label={`Type "${flashPhrase(partition)}" to confirm`}>
                        {(id) => (
                            <input
                                id={id}
                                value={typed}
                                onChange={(event) => setTyped(event.target.value)}
                                autoComplete="off"
                                autoCapitalize="off"
                                spellCheck={false}
                                className={`${inputClass} font-mono`}
                            />
                        )}
                    </Field>
                )}
                <button
                    type="button"
                    disabled={!confirmed || busy !== null}
                    onClick={flash}
                    className="btn-primary self-start"
                >
                    Flash partition
                </button>
            </Leaf>
        </>
    );
}
