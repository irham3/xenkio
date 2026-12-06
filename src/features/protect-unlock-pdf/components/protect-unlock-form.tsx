'use client';

import { useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import {
    Lock,
    LockOpen,
    UploadSimple,
    File as FileIcon,
    X,
    Eye,
    EyeSlash,
    ShieldCheck,
    FileText,
    CheckCircle,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { processPdfSecurity } from '../lib/pdf-security';
import { PdfPermissions, SecurityAction } from '../types';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { DriveLinkImport } from '@/components/shared';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { useLeaveGuard } from '@/lib/leave-guard';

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
    const [file, setFile] = useState<File | null>(null);
    const [action, setAction] = useState<SecurityAction>('protect');
    const [isProcessing, setIsProcessing] = useState(false);
    useLeaveGuard(isProcessing);
    const [result, setResult] = useState<{ url: string; name: string } | null>(null);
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

    useEffect(() => {
        if (!result) return;
        return () => URL.revokeObjectURL(result.url);
    }, [result]);

    const passwordProblem =
        action === 'protect' ? (getPasswordProblem(password) ?? getPasswordProblem(ownerPassword)) : null;
    const canSubmit = !isProcessing && !passwordProblem && (action === 'unlock' || password.length > 0);

    const selectFile = (selected: File) => {
        setFile(selected);
        setResult(null);
        setPassword('');
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (acceptedFiles: File[]) => {
            if (acceptedFiles.length > 0) selectFile(acceptedFiles[0]);
        },
        onDropRejected: () => toast.error('Please choose a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        maxFiles: 1,
    });

    const handleRemoveFile = () => {
        setFile(null);
        setResult(null);
        setPassword('');
        setOwnerPassword('');
    };

    const changeAction = (next: SecurityAction) => {
        setAction(next);
        setResult(null);
    };

    const togglePermission = (key: keyof PdfPermissions, checked: boolean) => {
        setPermissions((current) => ({ ...current, [key]: checked }));
        setResult(null);
    };

    // Inputs are disabled while processing, so the result always matches what is on screen.
    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!file || !canSubmit) return;

        setIsProcessing(true);
        setResult(null);
        try {
            const blob = await processPdfSecurity(file, { action, password, ownerPassword, permissions });
            const prefix = action === 'protect' ? 'protected' : 'unlocked';
            setResult({ url: URL.createObjectURL(blob), name: `${prefix}-${file.name}` });
            toast.success(`PDF ${prefix}`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'An error occurred');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-3xl space-y-4">
            <div className="flex flex-col items-center gap-3 text-center">
                <div role="group" aria-label="Action" className="inline-flex gap-1 rounded-full bg-washi-deep p-1">
                    {(['protect', 'unlock'] as const).map((mode) => (
                        <button
                            key={mode}
                            type="button"
                            aria-pressed={action === mode}
                            disabled={isProcessing}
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
                {!file ? (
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
                                <h2 className="text-lg font-semibold text-ink">Drop your PDF here</h2>
                                <p className="text-gray-600">One PDF file, or click to browse</p>
                            </div>
                            <Button size="lg">
                                <UploadSimple className="mr-2 size-5" weight="duotone" />
                                Select PDF file
                            </Button>
                        </div>
                        <DriveLinkImport onFile={selectFile} />
                    </motion.div>
                ) : (
                    <motion.div
                        key="file-ready"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="panel space-y-6 p-5 sm:p-6"
                    >
                        <div className="flex items-center justify-between gap-3 border-b border-gray-200 pb-4">
                            <div className="flex min-w-0 items-center gap-3">
                                <FileIcon className="size-8 shrink-0 text-brand" weight="duotone" />
                                <div className="min-w-0">
                                    <p className="truncate font-semibold text-ink">{file.name}</p>
                                    <p className="font-mono text-xs text-gray-600">PDF, {formatSize(file.size)}</p>
                                </div>
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Remove file"
                                disabled={isProcessing}
                                onClick={handleRemoveFile}
                                className="shrink-0 text-gray-600 hover:bg-error-50 hover:text-error-600"
                            >
                                <X className="size-5" weight="duotone" />
                            </Button>
                        </div>

                        <form onSubmit={handleSubmit} className="max-w-md">
                            <fieldset disabled={isProcessing} className="space-y-6">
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
                                                setResult(null);
                                            }}
                                            autoComplete={action === 'protect' ? 'new-password' : 'current-password'}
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
                                        className={cn('text-xs', passwordProblem ? 'text-error-600' : 'text-gray-600')}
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
                                                setResult(null);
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
                                                <Label htmlFor="advanced" className="text-base font-semibold text-ink">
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

                                <Button type="submit" className="w-full h-12 text-base" disabled={!canSubmit}>
                                    {isProcessing
                                        ? 'Processing...'
                                        : action === 'protect'
                                          ? 'Protect PDF'
                                          : 'Unlock PDF'}
                                </Button>

                                {result && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        className="pt-4"
                                    >
                                        <Button asChild variant="outline" className="h-12 w-full text-base">
                                            <a href={result.url} download={result.name}>
                                                <CheckCircle className="w-5 h-5 mr-2" weight="duotone" />
                                                Download {action === 'protect' ? 'protected' : 'unlocked'} PDF
                                            </a>
                                        </Button>
                                    </motion.div>
                                )}
                            </fieldset>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
