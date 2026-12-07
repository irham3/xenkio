'use client';

import { useMemo, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { DriveLinkImport } from '@/components/shared';
import { motion, AnimatePresence } from 'motion/react';
import {
    Lock,
    LockOpen,
    UploadSimple,
    DownloadSimple,
    Plus,
    Eye,
    EyeSlash,
    ShieldCheck,
    FileText,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { BatchList } from '@/components/tools/batch-list';
import type { BatchItem } from '@/hooks/use-batch';
import { downloadAll } from '@/lib/batch-download';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { useProtectUnlock } from '../hooks/use-protect-unlock';
import { PdfPermissions, SecurityAction, SecurityOptions } from '../types';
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
    const [advancedOptions, setAdvancedOptions] = useState(false);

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
    const { items, add, start, reset, remove, retry, cancelOne, cancelAll, clear, isBusy, idleCount, done } =
        useProtectUnlock(options);

    const prefix = action === 'protect' ? 'protected' : 'unlocked';
    const passwordProblem =
        action === 'protect' ? (getPasswordProblem(password) ?? getPasswordProblem(ownerPassword)) : null;
    const canSubmit = !isBusy && idleCount > 0 && !passwordProblem && (action === 'unlock' || password.length > 0);

    const {
        getRootProps,
        getInputProps,
        isDragActive,
        open: openFilePicker,
    } = useDropzone({
        onDrop: add,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: true,
        noClick: items.length > 0,
        noKeyboard: items.length > 0,
    });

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
                <span className="min-w-0 flex-1 text-xs text-gray-700">{formatSize(result.size)}</span>
                <Button size="sm" variant="outline" onClick={() => downloadAll([{ name, blob: result }], name)}>
                    <DownloadSimple className="mr-1.5 size-4" weight="duotone" />
                    Download
                </Button>
            </>
        );
    };

    const handleDownloadAll = () =>
        downloadAll(
            done.flatMap(({ file, result }) => (result ? [{ name: `${prefix}-${file.name}`, blob: result }] : [])),
            `${prefix}-pdfs.zip`,
        );

    return (
        <div className="mx-auto w-full max-w-3xl space-y-4">
            <div className="flex flex-col items-center gap-3 text-center">
                <div role="group" aria-label="Action" className="inline-flex gap-1 rounded-full bg-washi-deep p-1">
                    {(['protect', 'unlock'] as const).map((mode) => (
                        <button
                            key={mode}
                            type="button"
                            aria-pressed={action === mode}
                            disabled={isBusy}
                            onClick={() => changeAction(mode)}
                            className="flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-semibold text-gray-700 transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                        >
                            {mode === 'protect' ? (
                                <Lock className="size-4" weight="duotone" />
                            ) : (
                                <LockOpen className="size-4" weight="duotone" />
                            )}
                            {mode === 'protect' ? 'Protect' : 'Unlock'}
                        </button>
                    ))}
                </div>
                <p className="text-sm text-gray-600">
                    {action === 'protect' ? 'Encrypts with AES-128' : 'Saves a copy without protection or restrictions'}
                </p>
            </div>

            <AnimatePresence mode="wait">
                {items.length === 0 ? (
                    <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <div
                            {...getRootProps()}
                            className={cn(
                                'dropzone flex cursor-pointer flex-col items-center gap-4 px-6 py-12 text-center',
                                isDragActive && 'border-primary bg-primary-50',
                            )}
                        >
                            <input {...getInputProps()} />
                            {action === 'protect' ? (
                                <ShieldCheck className="size-10 text-brand" weight="duotone" />
                            ) : (
                                <FileText className="size-10 text-brand" weight="duotone" />
                            )}
                            <div className="space-y-1">
                                <h2 className="text-lg font-semibold text-ink">Drop your PDFs here</h2>
                                <p className="text-gray-600">As many PDF files as you like, or click to browse</p>
                            </div>
                            <Button size="lg">
                                <UploadSimple className="mr-2 size-5" weight="duotone" />
                                Select PDF files
                            </Button>
                        </div>
                        <DriveLinkImport onFile={(file) => add([file])} />
                    </motion.div>
                ) : (
                    <motion.div
                        key="file-ready"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                    >
                        <div className="space-y-4" {...getRootProps()}>
                            <input {...getInputProps()} />
                            <div className="panel space-y-6 p-5 sm:p-6">
                                <form onSubmit={handleSubmit} className="max-w-md">
                                    <fieldset disabled={isBusy} className="space-y-6">
                                        <div className="space-y-2">
                                            <Label htmlFor="password">
                                                {action === 'protect' ? 'Set password' : 'Enter PDF password'}
                                            </Label>
                                            <div className="relative">
                                                <Input
                                                    id="password"
                                                    type={showPassword ? 'text' : 'password'}
                                                    value={password}
                                                    onChange={(e) => {
                                                        setPassword(e.target.value);
                                                        reset();
                                                    }}
                                                    autoComplete={
                                                        action === 'protect' ? 'new-password' : 'current-password'
                                                    }
                                                    aria-invalid={passwordProblem !== null}
                                                    aria-describedby="password-help"
                                                    placeholder={
                                                        action === 'protect'
                                                            ? 'Enter a strong password'
                                                            : 'Leave empty if the file opens without one'
                                                    }
                                                    className="pr-11"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                    className="absolute right-0 top-0 flex size-11 items-center justify-center text-gray-600 hover:text-ink"
                                                >
                                                    {showPassword ? (
                                                        <EyeSlash className="w-4 h-4" weight="duotone" />
                                                    ) : (
                                                        <Eye className="w-4 h-4" weight="duotone" />
                                                    )}
                                                </button>
                                            </div>
                                            <p
                                                id="password-help"
                                                aria-live="polite"
                                                className={cn(
                                                    'text-xs',
                                                    passwordProblem ? 'text-error-600' : 'text-gray-600',
                                                )}
                                            >
                                                {passwordProblem ??
                                                    (action === 'protect'
                                                        ? 'Up to 32 characters. A lost password cannot be recovered'
                                                        : '')}
                                            </p>
                                        </div>

                                        {action === 'protect' && (
                                            <div className="space-y-2">
                                                <Label htmlFor="ownerPassword" className="text-xs text-gray-600">
                                                    Owner password (optional)
                                                </Label>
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
                                                    className="text-sm"
                                                />
                                            </div>
                                        )}

                                        {action === 'protect' && (
                                            <div className="space-y-4">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center space-x-2">
                                                        <ShieldCheck className="size-5 text-brand" weight="duotone" />
                                                        <Label
                                                            htmlFor="advanced"
                                                            className="text-base font-semibold text-ink"
                                                        >
                                                            Advanced options
                                                        </Label>
                                                    </div>
                                                    <Switch
                                                        id="advanced"
                                                        checked={advancedOptions}
                                                        onCheckedChange={setAdvancedOptions}
                                                    />
                                                </div>

                                                <AnimatePresence>
                                                    {advancedOptions && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            className="space-y-4 overflow-hidden pt-2"
                                                        >
                                                            <div className="space-y-2">
                                                                <Label>Permissions</Label>
                                                                <div className="grid gap-x-3 sm:grid-cols-2">
                                                                    {PERMISSION_LABELS.map(({ key, label }) => (
                                                                        <div
                                                                            key={key}
                                                                            className="flex min-h-11 items-center space-x-2"
                                                                        >
                                                                            <Checkbox
                                                                                id={`perm-${key}`}
                                                                                checked={permissions[key]}
                                                                                onCheckedChange={(
                                                                                    c: boolean | 'indeterminate',
                                                                                ) => togglePermission(key, c === true)}
                                                                            />
                                                                            <Label
                                                                                htmlFor={`perm-${key}`}
                                                                                className="font-normal cursor-pointer"
                                                                            >
                                                                                {label}
                                                                            </Label>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        )}

                                        {(idleCount > 0 || isBusy) && (
                                            <Button
                                                type="submit"
                                                className="w-full h-12 text-base"
                                                disabled={!canSubmit}
                                            >
                                                {isBusy
                                                    ? 'Processing...'
                                                    : `${action === 'protect' ? 'Protect' : 'Unlock'} ${idleCount === 1 ? '1 file' : `${idleCount} files`}`}
                                            </Button>
                                        )}
                                    </fieldset>
                                </form>
                            </div>

                            <BatchList
                                items={items}
                                renderDone={renderDone}
                                onRemove={remove}
                                onRetry={retry}
                                onCancel={cancelOne}
                                onClear={clear}
                                onDownloadAll={handleDownloadAll}
                            />
                            <div className="flex flex-wrap gap-3">
                                {isBusy && (
                                    <Button variant="outline" onClick={cancelAll}>
                                        Cancel all
                                    </Button>
                                )}
                                <Button variant="outline" onClick={openFilePicker}>
                                    <Plus className="mr-2 size-4" weight="duotone" />
                                    Add more files
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
