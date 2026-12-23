'use client';

import { useMemo, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { Choices } from '@/components/tools/spread';
import { Fold } from '@/components/shared/fold';
import { FirstPage } from '@/components/tools/first-page';
import { DownloadSimple, Eye, EyeSlash } from '@phosphor-icons/react/dist/ssr';
import { Input } from '@/components/ui/input';
import { BatchList } from '@/components/tools/batch-list';
import type { BatchItem } from '@/hooks/use-batch';
import { downloadAll } from '@/lib/batch-download';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { useProtectUnlock } from '../hooks/use-protect-unlock';
import { PdfPermissions, SecurityAction, SecurityOptions } from '../types';
import { ProtectScene } from './protect-scene';
import { cn } from '@/lib/utils';

const PERMISSION_LABELS: { key: keyof PdfPermissions; label: string }[] = [
    { key: 'printing', label: 'Allow printing' },
    { key: 'copying', label: 'Allow copying' },
    { key: 'modifying', label: 'Allow modifying' },
    { key: 'annotating', label: 'Allow annotating' },
];

// AES-128 (security handler R4) reads at most 32 bytes, and viewers disagree outside ASCII.
function getPasswordProblem(value: string) {
    if (!/^[\x20-\x7e]*$/.test(value)) return 'Use only unaccented letters, numbers, spaces and common symbols.';
    if (value.length > 32) return 'Use 32 characters or fewer.';
    return null;
}

export function ProtectUnlockForm() {
    const [action, setAction] = useState<SecurityAction>('protect');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // Protect Options
    const [ownerPassword, setOwnerPassword] = useState('');
    const [permissions, setPermissions] = useState<PdfPermissions>({
        printing: true,
        modifying: false,
        copying: false,
        annotating: false,
    });

    const options = useMemo<SecurityOptions>(
        () => ({ action, password, ownerPassword, permissions }),
        [action, password, ownerPassword, permissions],
    );
    const { items, add, start, reset, remove, retry, cancelOne, cancelAll, isBusy, idleCount, done } =
        useProtectUnlock(options);

    const prefix = action === 'protect' ? 'protected' : 'unlocked';
    const passwordProblem =
        action === 'protect' ? (getPasswordProblem(password) ?? getPasswordProblem(ownerPassword)) : null;
    const canSubmit = !isBusy && idleCount > 0 && !passwordProblem && (action === 'unlock' || password.length > 0);

    const dropzone = useDropzone({
        onDrop: add,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: true,
        noClick: items.length > 0,
        noKeyboard: items.length > 0,
    });
    const { getRootProps, getInputProps } = dropzone;
    const adder = useDropzone({ onDrop: add, accept: { 'application/pdf': ['.pdf'] }, multiple: true });

    // A result belongs to the settings that produced it.
    const changeAction = (next: SecurityAction) => {
        setAction(next);
        reset();
    };

    const togglePermission = (key: keyof PdfPermissions, checked: boolean) => {
        setPermissions((current) => ({ ...current, [key]: checked }));
        reset();
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        if (canSubmit) start();
    };

    const renderDone = ({ file, result }: BatchItem<Blob>) => {
        if (!result) return null;
        const name = `${prefix}-${file.name}`;
        return (
            <>
                <span className="min-w-0 flex-1 text-gray-600">{formatSize(result.size)}</span>
                <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => downloadAll([{ name, blob: result }], name)}
                >
                    <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                    Download
                </button>
            </>
        );
    };

    const handleDownloadAll = () =>
        downloadAll(
            done.flatMap(({ file, result }) => (result ? [{ name: `${prefix}-${file.name}`, blob: result }] : [])),
            `${prefix}-pdfs.zip`,
        );

    const modeChoice = (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Choices<SecurityAction>
                legend="Action"
                name="protect-unlock-action"
                options={[
                    { value: 'protect', label: 'Protect', disabled: isBusy },
                    { value: 'unlock', label: 'Unlock', disabled: isBusy },
                ]}
                value={action}
                onChange={changeAction}
            />
            <p className="text-gray-600">
                {action === 'protect' ? 'Encrypts with AES-128' : 'Saves a copy without protection or restrictions'}
            </p>
        </div>
    );

    if (items.length === 0) {
        return (
            <div className="space-y-4">
                {modeChoice}
                <StartSheet
                    dropzone={dropzone}
                    title={action === 'protect' ? 'Drop PDFs to lock' : 'Drop locked PDFs here'}
                    hint={
                        action === 'protect'
                            ? 'As many files as you like, locked with one password'
                            : 'As many files as you like. You type the password next'
                    }
                    action="Choose PDF files"
                    onFiles={add}
                    sample={action === 'protect' ? { label: 'Try a sample contract', files: ['contract'] } : undefined}
                    scene={<ProtectScene />}
                />
            </div>
        );
    }

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_20rem]" {...getRootProps()}>
            <div className="tool-stage min-w-0 space-y-6">
                <input {...getInputProps()} />
                <FirstPage file={items[0].file} className="mx-auto" />
                <BatchList
                    items={items}
                    renderDone={renderDone}
                    onRemove={remove}
                    onRetry={retry}
                    onCancel={cancelOne}
                    onDownloadAll={handleDownloadAll}
                />
                <div className="flex flex-wrap items-center gap-3">
                    <AddFiles dropzone={adder} label="Add more files" drive={{ onFiles: add }} />
                    {isBusy && (
                        <button type="button" className="btn-secondary" onClick={cancelAll}>
                            Cancel all
                        </button>
                    )}
                </div>
            </div>

            <div className="tool-side space-y-5">
                {modeChoice}
                <form onSubmit={handleSubmit} className="border-t border-dashed border-gray-300 pt-5">
                    <fieldset disabled={isBusy} className="space-y-5">
                        <div className="space-y-2">
                            <label htmlFor="password" className="block font-medium text-ink">
                                {action === 'protect' ? 'Set password' : 'Enter PDF password'}
                            </label>
                            <div className="relative">
                                <Input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        reset();
                                    }}
                                    autoComplete={action === 'protect' ? 'new-password' : 'current-password'}
                                    aria-invalid={passwordProblem !== null}
                                    aria-describedby="password-help"
                                    placeholder={
                                        action === 'protect'
                                            ? 'Enter a strong password'
                                            : 'Empty if it opens without one'
                                    }
                                    className="pr-11"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute top-0 right-0 flex size-11 items-center justify-center text-gray-600 hover:text-ink"
                                >
                                    {showPassword ? (
                                        <EyeSlash className="size-5" weight="bold" />
                                    ) : (
                                        <Eye className="size-5" weight="bold" />
                                    )}
                                </button>
                            </div>
                            <p
                                id="password-help"
                                aria-live="polite"
                                className={cn('text-[0.9375rem]', passwordProblem ? 'text-error-600' : 'text-gray-600')}
                            >
                                {passwordProblem ??
                                    (action === 'protect'
                                        ? 'Up to 32 characters. A lost password cannot be recovered'
                                        : '')}
                            </p>
                        </div>

                        {action === 'protect' && (
                            <div className="space-y-2">
                                <label htmlFor="ownerPassword" className="block font-medium text-ink">
                                    Owner password (optional)
                                </label>
                                <Input
                                    id="ownerPassword"
                                    type="password"
                                    value={ownerPassword}
                                    onChange={(e) => {
                                        setOwnerPassword(e.target.value);
                                        reset();
                                    }}
                                    autoComplete="new-password"
                                    placeholder="A random one is used if empty"
                                />
                            </div>
                        )}

                        {action === 'protect' && (
                            <Fold label="Advanced options">
                                <fieldset className="pb-2">
                                    <legend className="font-medium text-ink">Permissions</legend>
                                    {PERMISSION_LABELS.map(({ key, label }) => (
                                        <label
                                            key={key}
                                            className="flex min-h-11 cursor-pointer items-center gap-3 text-ink"
                                        >
                                            <input
                                                type="checkbox"
                                                className="size-[1.125rem] shrink-0 accent-primary"
                                                checked={permissions[key]}
                                                onChange={(event) => togglePermission(key, event.target.checked)}
                                            />
                                            {label}
                                        </label>
                                    ))}
                                </fieldset>
                            </Fold>
                        )}

                        {(idleCount > 0 || isBusy) && (
                            <div className="tool-action">
                                <button type="submit" className="btn-primary min-h-12 w-full" disabled={!canSubmit}>
                                    {isBusy
                                        ? 'Processing'
                                        : `${action === 'protect' ? 'Protect' : 'Unlock'} ${idleCount === 1 ? '1 file' : `${idleCount} files`}`}
                                </button>
                            </div>
                        )}
                    </fieldset>
                </form>
            </div>
        </div>
    );
}
