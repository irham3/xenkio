'use client';

import { useRef, useState } from 'react';
import {
    ArrowsClockwise,
    CaretDown,
    DownloadSimple,
    Key as KeyIcon,
    UploadSimple,
} from '@phosphor-icons/react/dist/ssr';
import { CopyButton } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { calculatePasswordStrength } from '@/features/password-strength/lib/password-utils';
import { save } from '@/lib/batch-download';
import { cn } from '@/lib/utils';
import { createKeyPair, keyFileText, parseRecipients, recipientsFromFile, type Lock } from '../lib/age';
import { wordPassphrase } from '../lib/passphrase';
import { PassphraseField } from './passphrase-field';

export interface LockForm {
    method: Lock['kind'];
    passphrase: string;
    confirm: string;
    recipients: string;
    /** A key pair made on this page, until its secret key has been downloaded. */
    pair: { identity: string; recipient: string; saved: boolean } | null;
}

export const EMPTY_LOCK: LockForm = { method: 'passphrase', passphrase: '', confirm: '', recipients: '', pair: null };

/** The lock to encrypt with, or what is still missing. */
export function readLock(form: LockForm): { lock: Lock; problem: null } | { lock: null; problem: string } {
    const missing = (problem: string) => ({ lock: null, problem });
    if (form.method === 'passphrase') {
        if (!form.passphrase) return missing('Type a passphrase, or generate one.');
        if (form.passphrase !== form.confirm) return missing('The two passphrases do not match yet.');
        return { lock: { kind: 'passphrase', passphrase: form.passphrase }, problem: null };
    }
    const { recipients, error } = parseRecipients(form.recipients);
    if (error) return missing(error);
    if (!recipients.length) return missing('Paste at least one public key, or create a key pair.');
    if (form.pair && !form.pair.saved && recipients.includes(form.pair.recipient)) {
        return missing('Download your secret key first. Without it nobody can open these files.');
    }
    return { lock: { kind: 'recipients', recipients }, problem: null };
}

const STRENGTH = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];

function Strength({ passphrase }: { passphrase: string }) {
    const { score, feedback } = calculatePasswordStrength(passphrase);
    const color = score < 2 ? 'bg-error-600' : score < 3 ? 'bg-warning-500' : 'bg-success-600';
    return (
        <div className="space-y-1.5">
            <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4].map((bar) => (
                    <span key={bar} className={cn('h-1.5 rounded-full', score >= bar ? color : 'bg-gray-200')} />
                ))}
            </div>
            <p className="text-sm text-gray-700" aria-live="polite">
                {STRENGTH[score]}
                {score < 3 && feedback.warning ? `. ${feedback.warning}` : ''}
            </p>
        </div>
    );
}

interface LockSettingsProps {
    form: LockForm;
    onChange: (patch: Partial<LockForm>) => void;
}

export function LockSettings({ form, onChange }: LockSettingsProps) {
    const advanced = form.method === 'recipients';
    return (
        <div className="space-y-4">
            {advanced ? (
                <KeyLock form={form} onChange={onChange} />
            ) : (
                <PassphraseLock form={form} onChange={onChange} />
            )}
            <button
                type="button"
                aria-expanded={advanced}
                onClick={() => onChange({ method: advanced ? 'passphrase' : 'recipients' })}
                className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg text-sm font-medium text-primary-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
                {advanced ? 'Use a passphrase instead' : 'Advanced: use public keys instead'}
                <CaretDown className={cn('size-4', advanced && 'rotate-180')} weight="bold" aria-hidden />
            </button>
        </div>
    );
}

function PassphraseLock({ form, onChange }: LockSettingsProps) {
    const [visible, setVisible] = useState(false);
    const [generated, setGenerated] = useState('');
    // A generated phrase was never typed, so there is nothing to type again.
    const isGenerated = generated !== '' && form.passphrase === generated;
    const generate = () => {
        const passphrase = wordPassphrase();
        setGenerated(passphrase);
        onChange({ passphrase, confirm: passphrase });
        setVisible(true);
    };
    return (
        <div className="space-y-3">
            <PassphraseField
                label="Passphrase"
                value={form.passphrase}
                onChange={(passphrase) => onChange({ passphrase })}
                visible={visible}
                onToggle={() => setVisible((v) => !v)}
                autoComplete="new-password"
            />
            {form.passphrase && <Strength passphrase={form.passphrase} />}
            {!isGenerated && (
                <PassphraseField
                    label="Type it again"
                    value={form.confirm}
                    onChange={(confirm) => onChange({ confirm })}
                    visible={visible}
                    autoComplete="new-password"
                />
            )}
            <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={generate}>
                    <ArrowsClockwise className="mr-2 size-4" weight="bold" aria-hidden />
                    Generate one for me
                </Button>
                {visible && <CopyButton value={form.passphrase} label="Copy" className="h-11" />}
            </div>
            <p className="text-sm text-gray-600">Keep it somewhere safe. It cannot be reset.</p>
        </div>
    );
}

function KeyLock({ form, onChange }: LockSettingsProps) {
    const { recipients, error } = parseRecipients(form.recipients);
    const picker = useRef<HTMLInputElement>(null);
    const [fileError, setFileError] = useState<string | null>(null);
    const loadKeys = async (files: File[]) => {
        const lists = await Promise.all(files.map(async (file) => recipientsFromFile(await file.text())));
        const empty = files.filter((_, i) => !lists[i].length).map((file) => file.name);
        setFileError(empty.length ? `No age key found in ${empty.join(', ')}.` : null);
        const found = lists.flat();
        if (found.length) onChange({ recipients: [form.recipients.trim(), ...found].filter(Boolean).join('\n') });
    };
    const createKey = async () => {
        const pair = await createKeyPair();
        const lines = form.recipients.trim();
        onChange({
            pair: { ...pair, saved: false },
            recipients: lines ? `${lines}\n${pair.recipient}` : pair.recipient,
        });
    };
    const download = () => {
        if (!form.pair) return;
        save(new Blob([keyFileText(form.pair, new Date())], { type: 'text/plain' }), 'age-secret-key.txt');
        onChange({ pair: { ...form.pair, saved: true } });
    };

    return (
        <div className="space-y-3">
            <div className="space-y-1.5">
                <Label htmlFor="recipients">Public keys, one per line</Label>
                <Textarea
                    id="recipients"
                    value={form.recipients}
                    rows={3}
                    spellCheck={false}
                    autoCapitalize="none"
                    placeholder="age1…"
                    onChange={(event) => onChange({ recipients: event.target.value })}
                    className="font-mono"
                    aria-describedby="recipients-note"
                />
                <p id="recipients-note" className="text-sm text-gray-600" aria-live="polite">
                    {error ??
                        (recipients.length
                            ? `${recipients.length} ${recipients.length === 1 ? 'key' : 'keys'}. Any one of them can open the files.`
                            : 'Paste the public key of each person who should open the files.')}
                </p>
            </div>
            <input
                ref={picker}
                type="file"
                multiple
                className="hidden"
                onChange={(event) => {
                    void loadKeys([...(event.target.files ?? [])]);
                    event.target.value = '';
                }}
            />
            <Button type="button" variant="outline" onClick={() => picker.current?.click()}>
                <UploadSimple className="mr-2 size-4" weight="bold" aria-hidden />
                Add keys from a file
            </Button>
            {fileError && (
                <p role="alert" className="text-sm text-error-600">
                    {fileError}
                </p>
            )}
            {form.pair ? (
                <div className="space-y-3 rounded-lg bg-washi-deep p-4">
                    <p className="text-sm text-ink">
                        Your key pair is ready and your public key is in the list. The secret key opens the files:
                        download it and keep it private. This page does not keep a copy.
                    </p>
                    <p className="break-all font-mono text-xs text-gray-700">{form.pair.recipient}</p>
                    <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" onClick={download}>
                            <DownloadSimple className="mr-2 size-4" weight="bold" aria-hidden />
                            {form.pair.saved ? 'Download secret key again' : 'Download secret key'}
                        </Button>
                        <CopyButton value={form.pair.recipient} label="Copy public key" className="h-11" />
                    </div>
                </div>
            ) : (
                <Button type="button" variant="outline" onClick={() => void createKey()}>
                    <KeyIcon className="mr-2 size-4" weight="bold" aria-hidden />
                    Create my key pair
                </Button>
            )}
        </div>
    );
}
