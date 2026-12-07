'use client';

import { WHISPER_MODELS, type WhisperModelId } from '../constants';

interface ModelSelectorProps {
    value: WhisperModelId | null;
    onChange: (value: WhisperModelId) => void;
    disabled?: boolean;
}

export function ModelSelector({ value, onChange, disabled }: ModelSelectorProps) {
    return (
        <fieldset className="space-y-2" disabled={disabled}>
            <legend className="mb-1.5 text-sm font-medium text-ink">Accuracy</legend>
            {(Object.keys(WHISPER_MODELS) as WhisperModelId[]).map((id) => (
                <label
                    key={id}
                    className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-gray-300 bg-surface p-3 text-sm has-[:checked]:border-ink has-[:disabled]:opacity-50"
                >
                    <input
                        type="radio"
                        name="whisper-model"
                        className="mt-0.5"
                        checked={value === id}
                        onChange={() => onChange(id)}
                    />
                    <span>
                        <span className="block font-medium text-ink">{WHISPER_MODELS[id].label}</span>
                        <span className="block text-gray-600">{WHISPER_MODELS[id].detail}</span>
                    </span>
                </label>
            ))}
        </fieldset>
    );
}
