'use client';

import { useCallback, useState } from 'react';
import { Warning } from '@phosphor-icons/react/dist/ssr';
import type { FastbootDevice } from 'android-fastboot';
import { Button } from '@/components/ui/button';
import { connectionError, flashPhrase, isPartitionName, parseVariables, type Variable } from '../lib/parse';
import { Field, inputClass, Status, type Message } from './fields';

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
            <div className="panel space-y-3 p-5 text-sm text-gray-600">
                <p>
                    Restart the device into its bootloader (fastboot mode), usually by holding volume down while it
                    starts, then plug it in.
                </p>
                <Button type="button" size="lg" disabled={busy !== null} onClick={() => void connect()}>
                    Connect over Fastboot
                </Button>
                <Status busy={busy} message={message} />
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <div className="panel space-y-4 p-5">
                <div className="flex flex-wrap gap-2">
                    {(
                        [
                            ['Restart', ''],
                            ['Restart to bootloader', 'bootloader'],
                            ['Restart to recovery', 'recovery'],
                        ] as const
                    ).map(([label, target]) => (
                        <Button
                            key={label}
                            type="button"
                            variant="outline"
                            disabled={busy !== null}
                            onClick={() =>
                                void run('Restarting…', async () => {
                                    await device.reboot(target);
                                    forget();
                                })
                            }
                        >
                            {label}
                        </Button>
                    ))}
                    <Button type="button" variant="ghost" disabled={busy !== null} onClick={forget}>
                        Disconnect
                    </Button>
                </div>
                <Status busy={busy} message={message} />
                {progress !== null && (
                    <progress className="w-full" max={1} value={progress} aria-label="Flash progress" />
                )}
                <table className="w-full text-left text-sm">
                    <caption className="pb-2 text-left font-semibold text-ink">
                        Bootloader variables ({variables.length})
                    </caption>
                    <tbody className="block max-h-72 overflow-auto">
                        {variables.map(({ name, value }) => (
                            <tr key={name} className="flex justify-between gap-3 border-b border-gray-100 py-1">
                                <th scope="row" className="break-all font-normal text-gray-600">
                                    {name}
                                </th>
                                <td className="break-all text-right font-mono text-ink">{value}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="panel space-y-4 p-5">
                <div role="alert" className="flex gap-3 rounded-xl border border-red-600 p-4 text-sm text-ink">
                    <Warning weight="bold" className="size-5 shrink-0 text-red-600" />
                    <p>
                        <strong>Flashing can brick the device or wipe its data.</strong> A wrong or damaged image, the
                        wrong partition, a locked bootloader or a pulled cable can leave it unable to start, and may
                        void the warranty. Back up first. Use only an image made for exactly this device.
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
                            className="block w-full text-sm text-gray-600"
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
                <Button type="button" variant="destructive" disabled={!confirmed || busy !== null} onClick={flash}>
                    Flash partition
                </Button>
            </div>
        </div>
    );
}
