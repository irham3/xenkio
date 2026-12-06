'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { UploadSimple, Key } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { getSecretError, isTotpAlgorithm, isTotpDigits, isTotpPeriod } from '../lib/totp';
import { scanQrFromFile } from '../lib/qr-scanner';
import { MAX_PERIOD_SECONDS, TOTP_ALGORITHMS, TOTP_DIGITS, type AccountForm } from '../types';

interface AddAccountModalProps {
    onAdd: (form: AccountForm) => boolean;
    onClose: () => void;
}

const DEFAULT_FORM: AccountForm = {
    name: '',
    issuer: '',
    secret: '',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
};

const INPUT_CLASS = 'field w-full px-3 text-sm';
const LABEL_CLASS = 'block space-y-1.5 text-xs font-semibold text-gray-600';

export function AddAccountModal({ onAdd, onClose }: AddAccountModalProps) {
    const [form, setForm] = useState<AccountForm>(DEFAULT_FORM);
    const [tab, setTab] = useState<'manual' | 'qr'>('manual');
    const [isDragging, setIsDragging] = useState(false);
    const [qrError, setQrError] = useState<string | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const processQrFile = useCallback(async (file: File) => {
        setIsScanning(true);
        setQrError(null);
        try {
            const scanned = await scanQrFromFile(file);
            setForm(scanned);
            setTab('manual');
            toast.success('QR code read, check the details');
        } catch (error) {
            setTab('qr');
            setQrError(error instanceof Error ? error.message : 'Failed to scan QR code');
        } finally {
            setIsScanning(false);
        }
    }, []);

    useEffect(() => {
        const handlePaste = (event: ClipboardEvent) => {
            const file = Array.from(event.clipboardData?.files ?? []).find((item) => item.type.startsWith('image/'));
            if (!file) return;
            event.preventDefault();
            void processQrFile(file);
        };
        document.addEventListener('paste', handlePaste);
        return () => document.removeEventListener('paste', handlePaste);
    }, [processQrFile]);

    const secretError = form.secret.trim() ? getSecretError(form.secret) : null;
    const isValid = form.name.trim() !== '' && form.secret.trim() !== '' && !secretError && isTotpPeriod(form.period);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        if (isValid && onAdd(form)) onClose();
    };

    const tabs = [
        { id: 'manual', label: 'Manual entry', Icon: Key },
        { id: 'qr', label: 'QR code', Icon: UploadSimple },
    ] as const;

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto bg-surface rounded-2xl">
                <DialogTitle className="text-base font-semibold text-ink">Add account</DialogTitle>
                <DialogDescription className="sr-only">
                    Enter a secret key or scan a setup QR code image.
                </DialogDescription>

                <div className="flex items-center gap-1 p-1.5 bg-washi-deep rounded-full [&_button]:min-h-11 [&_button]:rounded-full">
                    {tabs.map(({ id, label, Icon }) => (
                        <button
                            key={id}
                            type="button"
                            aria-pressed={tab === id}
                            onClick={() => setTab(id)}
                            className={cn(
                                'flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer',
                                tab === id
                                    ? 'bg-solid text-white'
                                    : 'text-gray-600 hover:text-gray-700 hover:bg-surface',
                            )}
                        >
                            <Icon className="w-3.5 h-3.5" aria-hidden />
                            {label}
                        </button>
                    ))}
                </div>

                {tab === 'qr' ? (
                    <div className="space-y-3">
                        <button
                            type="button"
                            onDragOver={(event) => {
                                event.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={(event) => {
                                event.preventDefault();
                                setIsDragging(false);
                                const file = event.dataTransfer.files[0];
                                if (file) void processQrFile(file);
                            }}
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isScanning}
                            className={cn(
                                'w-full border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors',
                                isDragging
                                    ? 'border-primary-400 bg-primary-50'
                                    : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50',
                            )}
                        >
                            <UploadSimple className="w-8 h-8 text-gray-400 mx-auto mb-3" aria-hidden />
                            <span className="block text-sm font-medium text-gray-700">
                                {isScanning ? 'Scanning...' : 'Drop a QR image or click to browse'}
                            </span>
                            <span className="block text-xs text-gray-600 mt-1">Any image file; pasting also works</span>
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) void processQrFile(file);
                                event.target.value = '';
                            }}
                        />
                        {qrError && (
                            <p role="alert" className="text-sm text-error-600 bg-error-50 rounded-lg px-3 py-2">
                                {qrError}
                            </p>
                        )}
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className={LABEL_CLASS}>
                                <span>
                                    Account name{' '}
                                    <span className="text-error-600" aria-hidden>
                                        *
                                    </span>
                                </span>
                                <input
                                    type="text"
                                    value={form.name}
                                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                                    placeholder="user@example.com"
                                    className={INPUT_CLASS}
                                    required
                                />
                            </label>
                            <label className={LABEL_CLASS}>
                                <span>Issuer</span>
                                <input
                                    type="text"
                                    value={form.issuer}
                                    onChange={(e) => setForm((prev) => ({ ...prev, issuer: e.target.value }))}
                                    placeholder="GitHub"
                                    className={INPUT_CLASS}
                                />
                            </label>
                        </div>

                        <label className={LABEL_CLASS}>
                            <span>
                                Secret key{' '}
                                <span className="text-error-600" aria-hidden>
                                    *
                                </span>
                            </span>
                            <input
                                type="text"
                                value={form.secret}
                                onChange={(e) => setForm((prev) => ({ ...prev, secret: e.target.value }))}
                                placeholder="JBSWY3DPEHPK3PXP"
                                className={cn(INPUT_CLASS, 'font-mono')}
                                autoComplete="off"
                                autoCapitalize="characters"
                                spellCheck={false}
                                aria-invalid={secretError !== null}
                                required
                            />
                        </label>
                        {secretError && (
                            <p role="alert" className="text-xs text-error-600">
                                {secretError}
                            </p>
                        )}

                        <div className="grid grid-cols-3 gap-3">
                            <label className={LABEL_CLASS}>
                                <span>Algorithm</span>
                                <select
                                    value={form.algorithm}
                                    onChange={(e) => {
                                        const algorithm = e.target.value;
                                        if (isTotpAlgorithm(algorithm)) setForm((prev) => ({ ...prev, algorithm }));
                                    }}
                                    className={cn(INPUT_CLASS, 'cursor-pointer')}
                                >
                                    {TOTP_ALGORITHMS.map((algorithm) => (
                                        <option key={algorithm}>{algorithm}</option>
                                    ))}
                                </select>
                            </label>
                            <label className={LABEL_CLASS}>
                                <span>Digits</span>
                                <select
                                    value={form.digits}
                                    onChange={(e) => {
                                        const digits = Number(e.target.value);
                                        if (isTotpDigits(digits)) setForm((prev) => ({ ...prev, digits }));
                                    }}
                                    className={cn(INPUT_CLASS, 'cursor-pointer')}
                                >
                                    {TOTP_DIGITS.map((digits) => (
                                        <option key={digits}>{digits}</option>
                                    ))}
                                </select>
                            </label>
                            <label className={LABEL_CLASS}>
                                <span>Period (s)</span>
                                <input
                                    type="number"
                                    min={1}
                                    max={MAX_PERIOD_SECONDS}
                                    step={1}
                                    value={form.period || ''}
                                    onChange={(e) => setForm((prev) => ({ ...prev, period: Number(e.target.value) }))}
                                    className={INPUT_CLASS}
                                    required
                                />
                            </label>
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="btn-secondary flex-1 text-sm cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={!isValid}
                                className="flex-1 px-4 py-2.5 text-sm font-semibold rounded-full transition-colors cursor-pointer bg-solid text-white hover:bg-solid disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
                            >
                                Add account
                            </button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
