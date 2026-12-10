'use client';

import { useCallback, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Plus, UploadSimple, X } from '@phosphor-icons/react/dist/ssr';
import { Choice, DriveLinkImport } from '@/components/shared';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { useLeaveGuard } from '@/lib/leave-guard';
import { useCryptoJob, type Plan, type PlannedOutput } from '../hooks/use-crypto-job';
import { lockKindOf, NOT_AGE_MESSAGE, parseIdentities, unarmor, type LockKind } from '../lib/age';
import { canSaveToDisk } from '../lib/destination';
import { decryptedName, encryptedName, uniqueNames } from '../lib/names';
import { EMPTY_LOCK, LockSettings, readLock, type LockForm } from './lock-settings';
import { RunPanel } from './run-panel';
import { EMPTY_UNLOCK, readKey, UnlockSettings, type UnlockForm } from './unlock-settings';

type Mode = 'encrypt' | 'decrypt';
type Packing = 'zip' | 'each';

interface Item {
    id: string;
    file: File;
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

const isAgeName = (file: File) => /\.age$/i.test(file.name);

/** Reads a file for decrypting. `keys` is set instead when it turns out to be a key file. */
async function inspect(file: File): Promise<{ item?: Item; keys?: string[]; error?: string }> {
    try {
        const data = await unarmor(file);
        const lock = await lockKindOf(data);
        if (lock) return { item: { id: crypto.randomUUID(), file, data, lock } };
        const keys = file.size < 100_000 ? parseIdentities(await file.text()) : [];
        return keys.length ? { keys } : { error: `${file.name}: ${NOT_AGE_MESSAGE}` };
    } catch (error) {
        return { error: `${file.name}: ${error instanceof Error ? error.message : NOT_AGE_MESSAGE}` };
    }
}

export default function FileEncryptorTool() {
    const [mode, setMode] = useState<Mode>('encrypt');
    const [items, setItems] = useState<Item[]>([]);
    const [lockForm, setLockForm] = useState<LockForm>(EMPTY_LOCK);
    const [unlockForm, setUnlockForm] = useState<UnlockForm>(EMPTY_UNLOCK);
    const [packing, setPacking] = useState<Packing>('zip');
    const [rejected, setRejected] = useState<string[]>([]);
    const reduceMotion = useReducedMotion();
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
        async (files: File[]) => {
            if (!files.length) return;
            reset();
            // Dropping only .age files on an empty list means "open these".
            const next: Mode = items.length === 0 && files.every(isAgeName) ? 'decrypt' : mode;
            setMode(next);
            if (next === 'encrypt') {
                setRejected([]);
                setItems((old) => [
                    ...old,
                    ...files.map((file) => ({ id: crypto.randomUUID(), file, data: file, lock: null })),
                ]);
                return;
            }
            const read = await Promise.all(files.map(inspect));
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
    const open = () => picker.current?.click();
    const dragging = useWindowDrop((files) => void add(files), !running);

    useLeaveGuard(running, reset);
    useLeaveGuard(Boolean(lockForm.pair && !lockForm.pair.saved), undefined, UNSAVED_KEY);

    const zip = mode === 'encrypt' && items.length > 1 && packing === 'zip';
    const lock = readLock(lockForm);
    const kinds = items.flatMap((item) => (item.lock ? [item.lock] : []));
    const key = readKey(unlockForm, kinds);
    const problem = mode === 'encrypt' ? lock.problem : key.problem;

    const outputs = (): PlannedOutput[] => {
        const names = items.map((item) => item.file.name);
        if (zip) {
            return [{ name: 'files.zip.age', files: items.map((item) => item.data), names, zip: true }];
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

    const toDisk = canSaveToDisk(zip ? 1 : items.length);

    return (
        <div className="relative mx-auto w-full max-w-3xl space-y-6">
            <input
                ref={picker}
                type="file"
                multiple
                className="hidden"
                onChange={(event) => {
                    void add([...(event.target.files ?? [])]);
                    event.target.value = '';
                }}
            />
            {dragging && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-3 z-20 flex items-start justify-center rounded-[1.25rem] border-2 border-dashed border-primary bg-primary-50/80 pt-24"
                >
                    <p className="rounded-full bg-surface px-4 py-2 text-sm font-medium text-ink shadow-soft">
                        Drop to add files
                    </p>
                </div>
            )}

            <fieldset disabled={running}>
                <Choice
                    legend="What do you want to do?"
                    name="mode"
                    value={mode}
                    onChange={switchMode}
                    options={[
                        ['encrypt', 'Encrypt'],
                        ['decrypt', 'Decrypt'],
                    ]}
                />
            </fieldset>

            <section aria-labelledby="encryptor-step-files" className="space-y-4">
                <StepHeading step={1}>
                    <span id="encryptor-step-files">{mode === 'encrypt' ? 'Choose files' : 'Choose .age files'}</span>
                </StepHeading>
                {items.length === 0 ? (
                    <button
                        type="button"
                        onClick={open}
                        className="dropzone flex w-full cursor-pointer flex-col items-center justify-center gap-4 px-6 py-12 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                        <UploadSimple className="size-10 text-brand" weight="bold" aria-hidden />
                        <span className="space-y-2">
                            <span className="block text-lg font-semibold text-ink">
                                {mode === 'encrypt' ? 'Select any files' : 'Select encrypted files'}
                            </span>
                            <span className="block text-gray-600">or drop them anywhere on this page</span>
                        </span>
                        <span className="btn-primary">
                            <Plus className="size-4" weight="bold" aria-hidden />
                            Select files
                        </span>
                    </button>
                ) : (
                    <motion.div
                        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="space-y-3"
                    >
                        <ul className="panel max-h-80 overflow-y-auto px-4">
                            {items.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex items-center gap-3 border-b border-dashed border-gray-200 py-1.5 last:border-b-0"
                                >
                                    <span className="min-w-0 flex-1 truncate text-sm text-ink" title={item.file.name}>
                                        {item.file.name}
                                    </span>
                                    <span className="font-mono text-xs tabular-nums text-gray-600">
                                        {formatSize(item.file.size)}
                                    </span>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        disabled={running}
                                        aria-label={`Remove ${item.file.name}`}
                                        onClick={() => {
                                            reset();
                                            setItems((old) => old.filter((other) => other.id !== item.id));
                                        }}
                                    >
                                        <X className="size-4" weight="bold" aria-hidden />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                        <div className="flex flex-wrap gap-2">
                            <Button type="button" variant="outline" onClick={open} disabled={running}>
                                <Plus className="mr-2 size-4" weight="bold" aria-hidden />
                                Add more files
                            </Button>
                            <Button type="button" variant="outline" onClick={clear} disabled={running}>
                                Clear
                            </Button>
                        </div>
                    </motion.div>
                )}
                {rejected.length > 0 && (
                    <ul role="alert" className="space-y-1 text-sm text-error-600">
                        {rejected.map((message) => (
                            <li key={message}>{message}</li>
                        ))}
                    </ul>
                )}
                <DriveLinkImport onFile={(file) => void add([file])} disabled={running} />
            </section>

            {items.length > 0 && (
                <>
                    <section aria-labelledby="encryptor-step-key" className="panel space-y-4 p-5">
                        <StepHeading step={2}>
                            <span id="encryptor-step-key">{mode === 'encrypt' ? 'Set how to open it' : 'Unlock'}</span>
                        </StepHeading>
                        <fieldset disabled={running} className="space-y-4">
                            {mode === 'encrypt' ? (
                                <>
                                    <LockSettings form={lockForm} onChange={changeLock} />
                                    {items.length > 1 && (
                                        <div className="space-y-1.5 border-t border-dashed border-gray-200 pt-4">
                                            <Choice
                                                legend="You get"
                                                name="packing"
                                                value={packing}
                                                onChange={(value) => {
                                                    reset();
                                                    setPacking(value);
                                                }}
                                                options={[
                                                    ['zip', 'One encrypted ZIP'],
                                                    ['each', 'One .age per file'],
                                                ]}
                                            />
                                            <p className="text-sm text-gray-600">
                                                {packing === 'zip'
                                                    ? 'File names are hidden inside the ZIP.'
                                                    : 'Each file keeps its name, with .age added.'}
                                            </p>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <UnlockSettings form={unlockForm} kinds={kinds} onChange={changeUnlock} />
                            )}
                        </fieldset>
                    </section>

                    <section aria-labelledby="encryptor-step-run" className="panel space-y-4 p-5">
                        <StepHeading step={3}>
                            <span id="encryptor-step-run">{mode === 'encrypt' ? 'Encrypt' : 'Decrypt'}</span>
                        </StepHeading>
                        <RunPanel
                            action={mode === 'encrypt' ? 'Encrypt' : 'Decrypt'}
                            job={job}
                            problem={problem}
                            onRun={start}
                            onStartOver={clear}
                        />
                        <p className="text-sm text-gray-600">
                            {toDisk
                                ? 'The result is written straight to disk in small pieces, so large files work.'
                                : 'This browser keeps the result in memory until you download it, so very large files (over about 1 GB) may fail.'}
                        </p>
                    </section>
                </>
            )}
        </div>
    );
}
