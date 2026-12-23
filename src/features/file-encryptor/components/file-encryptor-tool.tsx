'use client';

import { useCallback, useRef, useState } from 'react';
import { DriveLinkImport } from '@/components/shared';
import { Choices } from '@/components/tools/spread';
import { StartSheet } from '@/components/tools/start-sheet';
import { FilePreview } from '@/components/tools/file-preview';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { useDropzone } from '@/lib/file-drop';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { useLeaveGuard } from '@/lib/leave-guard';
import { useCryptoJob, type Plan, type PlannedOutput } from '../hooks/use-crypto-job';
import { fromDrop, fromInput, type Picked } from '../lib/collect';
import { lockKindOf, NOT_AGE_MESSAGE, parseIdentities, unarmor, type LockKind } from '../lib/age';
import { decryptedName, encryptedName, uniqueNames } from '../lib/names';
import { EncryptorScene } from './encryptor-scene';
import { EMPTY_LOCK, LockSettings, readLock, type LockForm } from './lock-settings';
import { RunPanel } from './run-panel';
import { EMPTY_UNLOCK, readKey, UnlockSettings, type UnlockForm } from './unlock-settings';

type Mode = 'encrypt' | 'decrypt';
type Packing = 'zip' | 'each';

interface Item {
    id: string;
    file: File;
    /** The path inside a chosen folder, or the file name. */
    path: string;
    /** What is read: the file itself, or the binary form of a text-armored one. */
    data: Blob;
    /** Set for age files only. */
    lock: LockKind | null;
}

const UNSAVED_KEY = {
    title: 'Your secret key is not downloaded',
    description: 'This page does not keep a copy. Leave now and the key pair you created is gone.',
    leave: 'Leave anyway',
    stay: 'Stay',
};

const isAgeName = ({ file }: Picked) => /\.age$/i.test(file.name);

/** Longer lists are summarised, so a large folder stays quick. */
const SHOWN = 100;

/** The ZIP takes the folder's name when everything sits in one folder. */
function zipName(paths: string[]): string {
    const tops = new Set(paths.map((path) => (path.includes('/') ? path.slice(0, path.indexOf('/')) : '')));
    const [top] = tops;
    return `${tops.size === 1 && top ? top : 'files'}.zip.age`;
}

/** Reads a file for decrypting. `keys` is set instead when it turns out to be a key file. */
async function inspect({ file, path }: Picked): Promise<{ item?: Item; keys?: string[]; error?: string }> {
    try {
        const data = await unarmor(file);
        const lock = await lockKindOf(data);
        if (lock) return { item: { id: crypto.randomUUID(), file, path, data, lock } };
        // A key file starts with its keys, so the start is enough to recognise one.
        const keys = parseIdentities(await file.slice(0, 65_536).text());
        return keys.length ? { keys } : { error: `${path}: ${NOT_AGE_MESSAGE}` };
    } catch (error) {
        return { error: `${path}: ${error instanceof Error ? error.message : NOT_AGE_MESSAGE}` };
    }
}

export default function FileEncryptorTool() {
    const [mode, setMode] = useState<Mode>('encrypt');
    const [items, setItems] = useState<Item[]>([]);
    const [lockForm, setLockForm] = useState<LockForm>(EMPTY_LOCK);
    const [unlockForm, setUnlockForm] = useState<UnlockForm>(EMPTY_UNLOCK);
    const [packing, setPacking] = useState<Packing>('zip');
    const [rejected, setRejected] = useState<string[]>([]);
    const job = useCryptoJob();
    const { reset, run } = job;
    const running = job.status === 'running';

    // Anything that changes what would come out drops the previous result.
    const changeLock = useCallback(
        (patch: Partial<LockForm>) => {
            // Downloading the key does not change the output.
            if (!(patch.pair && Object.keys(patch).length === 1)) reset();
            setLockForm((form) => ({ ...form, ...patch }));
        },
        [reset],
    );
    const changeUnlock = useCallback(
        (patch: Partial<UnlockForm>) => {
            reset();
            setUnlockForm((form) => ({ ...form, ...patch }));
        },
        [reset],
    );

    const add = useCallback(
        async (picked: Picked[]) => {
            if (!picked.length) return;
            reset();
            // Dropping only .age files on an empty list means "open these".
            const next: Mode = items.length === 0 && picked.every(isAgeName) ? 'decrypt' : mode;
            setMode(next);
            if (next === 'encrypt') {
                setRejected([]);
                setItems((old) => [
                    ...old,
                    ...picked.map(({ file, path }) => ({
                        id: crypto.randomUUID(),
                        file,
                        path,
                        data: file,
                        lock: null,
                    })),
                ]);
                return;
            }
            const read = await Promise.all(picked.map(inspect));
            setItems((old) => [...old, ...read.flatMap((r) => (r.item ? [r.item] : []))]);
            setRejected(read.flatMap((r) => (r.error ? [r.error] : [])));
            const keys = read.flatMap((r) => r.keys ?? []);
            if (keys.length) setUnlockForm((form) => ({ ...form, fileKeys: keys }));
        },
        [items.length, mode, reset],
    );

    const clear = useCallback(() => {
        reset();
        setItems([]);
        setRejected([]);
        setUnlockForm(EMPTY_UNLOCK);
        // A key pair that was never downloaded survives, so it cannot be lost by accident.
        setLockForm((form) => ({ ...EMPTY_LOCK, method: form.method, pair: form.pair?.saved ? null : form.pair }));
    }, [reset]);

    const switchMode = (next: Mode) => {
        clear();
        setMode(next);
    };

    const picker = useRef<HTMLInputElement>(null);
    const folderPicker = useRef<HTMLInputElement>(null);
    const open = () => picker.current?.click();
    const openFolder = () => folderPicker.current?.click();
    const addDropped = async (files: File[], data: DataTransfer | null) => {
        try {
            const picked = await fromDrop(files, data);
            if (picked.length) await add(picked);
            else setRejected(['That folder has no files in it.']);
        } catch {
            setRejected(['A dropped folder could not be read. Try Choose a folder instead.']);
        }
    };
    const dragging = useWindowDrop((files, data) => void addDropped(files, data), !running);
    const pick = (event: React.ChangeEvent<HTMLInputElement>) => {
        void add(fromInput(event.target.files ?? []));
        event.target.value = '';
    };

    // The start sheet's file dialog. Drops are taken anywhere in the window instead, folders included.
    const addFiles = (files: File[]) => void add(fromInput(files));
    const dropzone = useDropzone({ onDrop: addFiles, noDrag: true, noClick: true, noKeyboard: true });

    useLeaveGuard(running, reset);
    useLeaveGuard(Boolean(lockForm.pair && !lockForm.pair.saved), undefined, UNSAVED_KEY);

    const packable = items.length > 1 || items.some((item) => item.path.includes('/'));
    const zip = mode === 'encrypt' && packable && packing === 'zip';
    const lock = readLock(lockForm);
    const kinds = items.flatMap((item) => (item.lock ? [item.lock] : []));
    const key = readKey(unlockForm, kinds);
    const problem = mode === 'encrypt' ? lock.problem : key.problem;

    const outputs = (): PlannedOutput[] => {
        const names = items.map((item) => item.path);
        if (zip) {
            return [{ name: zipName(names), files: items.map((item) => item.data), names, zip: true }];
        }
        const outputNames = uniqueNames(names.map(mode === 'encrypt' ? encryptedName : decryptedName));
        return items.map((item, i) => ({ name: outputNames[i], files: [item.data], names: [names[i]], zip: false }));
    };
    const start = () => {
        const plan: Plan | null =
            mode === 'encrypt'
                ? lock.lock && { mode, lock: lock.lock, outputs: outputs() }
                : key.key && { mode, key: key.key, outputs: outputs() };
        if (plan) void run(plan);
    };

    const overlay = dragging && (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-3 z-20 flex items-start justify-center bg-primary-50/80 pt-24 ring-2 ring-primary"
        >
            <p className="bg-surface px-4 py-2 font-medium text-ink shadow-soft">Drop to add files</p>
        </div>
    );
    const inputs = (
        <>
            <input ref={picker} type="file" multiple className="hidden" onChange={pick} />
            <input ref={folderPicker} type="file" {...{ webkitdirectory: '' }} className="hidden" onChange={pick} />
        </>
    );
    const modeChoice = (
        <fieldset disabled={running}>
            <Choices<Mode>
                legend="What do you want to do?"
                showLegend
                name="mode"
                value={mode}
                onChange={switchMode}
                options={[
                    { value: 'encrypt', label: 'Encrypt' },
                    { value: 'decrypt', label: 'Decrypt' },
                ]}
            />
        </fieldset>
    );
    const rejectedList = rejected.length > 0 && (
        <ul role="alert" className="space-y-1 text-error-600">
            {rejected.slice(0, 5).map((message, i) => (
                <li key={i} className="break-all">
                    {message}
                </li>
            ))}
            {rejected.length > 5 && <li>And {rejected.length - 5} more files were skipped.</li>}
        </ul>
    );

    if (items.length === 0) {
        return (
            <div className="relative w-full space-y-5">
                {inputs}
                {overlay}
                {modeChoice}
                <StartSheet
                    dropzone={dropzone}
                    title={mode === 'encrypt' ? 'Drop files here' : 'Drop .age files here'}
                    hint={
                        mode === 'encrypt'
                            ? 'Any file or folder, locked with a password or a key'
                            : 'Open them with the password or the key they were locked with'
                    }
                    action="Choose files"
                    onFiles={addFiles}
                    sample={mode === 'encrypt' ? { label: 'Try a sample contract', files: ['contract'] } : undefined}
                    scene={<EncryptorScene />}
                >
                    <button type="button" onClick={openFolder} className="link-action">
                        Choose a folder
                    </button>
                </StartSheet>
                {rejectedList}
            </div>
        );
    }

    return (
        <div className="relative grid w-full items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_24rem]">
            {inputs}
            {overlay}

            <section aria-labelledby="encryptor-files" className="tool-stage min-w-0 space-y-4">
                <h2 id="encryptor-files" className="text-xl font-semibold text-ink">
                    {items.length} {items.length === 1 ? 'file' : 'files'}
                </h2>
                <ul className="max-h-[28rem] divide-y divide-dashed divide-gray-300 overflow-y-auto">
                    {items.slice(0, SHOWN).map((item) => (
                        <li key={item.id} className="flex items-center gap-3 py-2">
                            <FilePreview file={item.file} name={item.path} />
                            <span className="min-w-0 flex-1 truncate text-ink" title={item.path}>
                                {item.path}
                            </span>
                            <span className="text-gray-600 tabular-nums">{formatSize(item.file.size)}</span>
                            <button
                                type="button"
                                className="link-action"
                                disabled={running}
                                aria-label={`Remove ${item.path}`}
                                onClick={() => {
                                    reset();
                                    setItems((old) => old.filter((other) => other.id !== item.id));
                                }}
                            >
                                Remove
                            </button>
                        </li>
                    ))}
                    {items.length > SHOWN && (
                        <li className="py-3 text-gray-600">
                            And {items.length - SHOWN} more, {items.length} files in all.
                        </li>
                    )}
                </ul>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                    <button type="button" className="btn-secondary" onClick={open} disabled={running}>
                        Add more files
                    </button>
                    <button type="button" className="btn-secondary" onClick={openFolder} disabled={running}>
                        Add a folder
                    </button>
                    <DriveLinkImport onFile={(file) => addFiles([file])} disabled={running} />
                    <button type="button" className="link-action" onClick={clear} disabled={running}>
                        Remove all files
                    </button>
                </div>
                {rejectedList}
            </section>

            <div className="tool-side min-w-0 space-y-6">
                {modeChoice}
                <section
                    aria-labelledby="encryptor-key"
                    className="space-y-4 border-t border-dashed border-gray-300 pt-5"
                >
                    <h2 id="encryptor-key" className="text-xl font-semibold text-ink">
                        {mode === 'encrypt' ? 'Set how to open it' : 'Unlock'}
                    </h2>
                    <fieldset disabled={running} className="space-y-4">
                        {mode === 'encrypt' ? (
                            <>
                                <LockSettings form={lockForm} onChange={changeLock} />
                                {packable && (
                                    <div className="space-y-2">
                                        <Choices<Packing>
                                            legend="You get"
                                            showLegend
                                            name="packing"
                                            value={packing}
                                            onChange={(value) => {
                                                reset();
                                                setPacking(value);
                                            }}
                                            options={[
                                                { value: 'zip', label: 'One encrypted ZIP' },
                                                { value: 'each', label: 'One .age per file' },
                                            ]}
                                        />
                                        <p className="text-gray-600">
                                            {packing === 'zip'
                                                ? 'File names are hidden, and folders keep their structure.'
                                                : 'Each file keeps its name and folder, with .age added.'}
                                        </p>
                                    </div>
                                )}
                            </>
                        ) : (
                            <UnlockSettings form={unlockForm} kinds={kinds} onChange={changeUnlock} />
                        )}
                    </fieldset>
                </section>

                <div className="border-t border-dashed border-gray-300 pt-5">
                    <RunPanel
                        action={mode === 'encrypt' ? 'Encrypt' : 'Decrypt'}
                        job={job}
                        problem={problem}
                        onRun={start}
                        onRetry={(indexes) => {
                            reset();
                            const failed = new Set(indexes);
                            setItems((old) => old.filter((_, i) => failed.has(i)));
                        }}
                    />
                </div>
            </div>
        </div>
    );
}
