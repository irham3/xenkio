'use client';

import { useRef, useState } from 'react';
import { UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { lockKindOf, parseIdentities, unarmor, type Key, type LockKind } from '../lib/age';
import { PassphraseField } from './passphrase-field';

export interface UnlockForm {
    passphrase: string;
    /** Pasted secret key. */
    secretKey: string;
    /** Secret keys loaded from a key file. */
    fileKeys: string[];
}

export const EMPTY_UNLOCK: UnlockForm = { passphrase: '', secretKey: '', fileKeys: [] };

/** The key for the chosen files, or what is still missing. `kinds` are what their headers ask for. */
export function readKey(
    form: UnlockForm,
    kinds: LockKind[],
): { key: Key; problem: null } | { key: null; problem: string } {
    const missing = (problem: string) => ({ key: null, problem });
    if (new Set(kinds).size > 1) {
        return missing('Some files need a passphrase and others a secret key. Decrypt one kind at a time.');
    }
    if (kinds[0] === 'passphrase') {
        if (!form.passphrase) return missing('Type the passphrase.');
        return { key: { kind: 'passphrase', passphrase: form.passphrase }, problem: null };
    }
    const pasted = parseIdentities(form.secretKey);
    if (form.secretKey.trim() && !pasted.length) {
        return missing('That is not an age secret key. It starts with AGE-SECRET-KEY-.');
    }
    const identities = [...form.fileKeys, ...pasted];
    if (!identities.length) return missing('Load your key file, or paste the secret key.');
    return { key: { kind: 'identities', identities }, problem: null };
}

interface UnlockSettingsProps {
    form: UnlockForm;
    kinds: LockKind[];
    onChange: (patch: Partial<UnlockForm>) => void;
}

export function UnlockSettings({ form, kinds, onChange }: UnlockSettingsProps) {
    const [visible, setVisible] = useState(false);
    const [fileError, setFileError] = useState<string | null>(null);
    const picker = useRef<HTMLInputElement>(null);

    const loadKeyFiles = async (files: File[]) => {
        const keys: string[] = [];
        const problems: string[] = [];
        for (const file of files) {
            const found = parseIdentities(await file.text());
            keys.push(...found);
            if (found.length) continue;
            const locked = await unarmor(file)
                .then(lockKindOf)
                .catch(() => null);
            problems.push(
                locked
                    ? `${file.name} is itself encrypted. Decrypt it here first, then load the result.`
                    : `${file.name} has no age secret key in it.`,
            );
        }
        setFileError(problems.length ? problems.join(' ') : null);
        if (keys.length) onChange({ fileKeys: [...new Set([...form.fileKeys, ...keys])] });
    };

    if (kinds.includes('passphrase')) {
        return (
            <PassphraseField
                label="Passphrase"
                value={form.passphrase}
                onChange={(passphrase) => onChange({ passphrase })}
                visible={visible}
                onToggle={() => setVisible((v) => !v)}
                autoComplete="current-password"
            />
        );
    }

    return (
        <div className="space-y-3">
            <p className="text-sm text-gray-700">These files were encrypted to a public key. Add its secret key.</p>
            <input
                ref={picker}
                type="file"
                multiple
                className="hidden"
                onChange={(event) => {
                    void loadKeyFiles([...(event.target.files ?? [])]);
                    event.target.value = '';
                }}
            />
            <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" onClick={() => picker.current?.click()}>
                    <UploadSimple className="mr-2 size-4" weight="bold" aria-hidden />
                    Load key file
                </Button>
                <p className="text-sm text-gray-700" aria-live="polite">
                    {form.fileKeys.length > 0 &&
                        `${form.fileKeys.length} secret ${form.fileKeys.length === 1 ? 'key' : 'keys'} loaded.`}
                </p>
            </div>
            {fileError && (
                <p role="alert" className="text-sm text-error-600">
                    {fileError}
                </p>
            )}
            <div className="space-y-1.5">
                <Label htmlFor="secret-key">Or paste the secret key</Label>
                <Input
                    id="secret-key"
                    type="password"
                    value={form.secretKey}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="AGE-SECRET-KEY-1…"
                    onChange={(event) => onChange({ secretKey: event.target.value })}
                />
            </div>
        </div>
    );
}
