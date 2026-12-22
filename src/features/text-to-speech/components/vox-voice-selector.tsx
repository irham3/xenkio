'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { VOXCPM_VOICES, type VoxVoice } from '../voxcpm';

interface VoxVoiceSelectorProps {
    value: VoxVoice;
    onChange: (value: VoxVoice) => void;
    disabled?: boolean;
}

export function VoxVoiceSelector({ value, onChange, disabled }: VoxVoiceSelectorProps) {
    return (
        <div className="space-y-1.5">
            <label htmlFor="vox-voice" className="font-medium text-ink">
                Voice
            </label>
            <Select value={value} onValueChange={(next) => onChange(next as VoxVoice)} disabled={disabled}>
                <SelectTrigger id="vox-voice" className="w-full">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {Object.entries(VOXCPM_VOICES).map(([id, { label }]) => (
                        <SelectItem key={id} value={id}>
                            {label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <p className="text-[0.9375rem] text-gray-600">
                The language is found from the text. Without a description, the voice can change from sentence to
                sentence. Never use it to pass off a voice as a real person, and say when speech is AI-made.
            </p>
        </div>
    );
}
