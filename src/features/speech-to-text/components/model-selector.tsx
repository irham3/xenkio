'use client';

import { WHISPER_MODELS, type WhisperModelId } from '../constants';

interface ModelSelectorProps {
    value: WhisperModelId | null;
    onChange: (value: WhisperModelId) => void;
    disabled?: boolean;
}

export function ModelSelector({ value, onChange, disabled }: ModelSelectorProps) {
    return (
        <fieldset disabled={disabled}>
            <legend className="mb-1 font-medium text-ink">Accuracy</legend>
            {(Object.keys(WHISPER_MODELS) as WhisperModelId[]).map((id) => (
                <label
                    key={id}
                    className="flex min-h-11 cursor-pointer items-start gap-3 border-b border-dashed border-gray-300 py-2 has-[:disabled]:opacity-50"
                >
                    <input
                        type="radio"
                        name="whisper-model"
                        className="mt-1 size-[1.125rem] shrink-0 accent-primary"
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
