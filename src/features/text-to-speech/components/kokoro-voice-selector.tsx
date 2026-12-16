'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { KOKORO_VOICES, type KokoroVoice } from '../kokoro';

interface KokoroVoiceSelectorProps {
    value: KokoroVoice;
    onChange: (value: KokoroVoice) => void;
    disabled?: boolean;
}

export function KokoroVoiceSelector({ value, onChange, disabled }: KokoroVoiceSelectorProps) {
    return (
        <div className="space-y-1.5">
            <label htmlFor="kokoro-voice" className="text-sm font-medium text-ink">
                Voice
            </label>
            <Select value={value} onValueChange={(next) => onChange(next as KokoroVoice)} disabled={disabled}>
                <SelectTrigger id="kokoro-voice" className="w-full">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {Object.entries(KOKORO_VOICES).map(([id, label]) => (
                        <SelectItem key={id} value={id}>
                            {label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}
