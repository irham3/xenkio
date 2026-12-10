'use client';

import { useId } from 'react';
import { Eye, EyeSlash } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface PassphraseFieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    visible: boolean;
    /** Leave out to hide the show button, for a field that follows another one. */
    onToggle?: () => void;
    autoComplete: 'new-password' | 'current-password';
}

export function PassphraseField({ label, value, onChange, visible, onToggle, autoComplete }: PassphraseFieldProps) {
    const id = useId();
    return (
        <div className="space-y-1.5">
            <Label htmlFor={id}>{label}</Label>
            <div className="flex gap-2">
                <Input
                    id={id}
                    type={visible ? 'text' : 'password'}
                    value={value}
                    autoComplete={autoComplete}
                    autoCapitalize="none"
                    spellCheck={false}
                    onChange={(event) => onChange(event.target.value)}
                />
                {onToggle && (
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="shrink-0"
                        onClick={onToggle}
                        aria-label={visible ? 'Hide passphrase' : 'Show passphrase'}
                        aria-pressed={visible}
                    >
                        {visible ? (
                            <EyeSlash className="size-5" weight="bold" aria-hidden />
                        ) : (
                            <Eye className="size-5" weight="bold" aria-hidden />
                        )}
                    </Button>
                )}
            </div>
        </div>
    );
}
