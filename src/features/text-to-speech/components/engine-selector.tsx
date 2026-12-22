'use client';

import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { KOKORO_MODELS, type KokoroSize } from '../kokoro';
import { VOXCPM } from '../voxcpm';

export type SpeechEngine = 'browser' | KokoroSize | 'voxcpm2';

const SIZES = Object.keys(KOKORO_MODELS) as KokoroSize[];

interface EngineSelectorProps {
    value: SpeechEngine;
    onChange: (value: SpeechEngine) => void;
    disabled?: boolean;
}

export function EngineSelector({ value, onChange, disabled }: EngineSelectorProps) {
    const { items } = useDownloads([...SIZES.map((size) => KOKORO_MODELS[size].downloadId), VOXCPM.downloadId]);
    const engines: { id: SpeechEngine; label: string; detail: string; blocked?: boolean }[] = [
        {
            id: 'browser',
            label: 'Browser voices',
            detail: 'Free, nothing to download. Voices and languages come from your device.',
        },
        ...SIZES.map((id) => {
            const { downloadId, name, detail } = KOKORO_MODELS[id];
            const state = items[downloadId];
            return {
                id,
                label: state ? `${name} (${formatDownloadSize(state.size)})` : name,
                detail: state?.note ?? `English only. ${detail}`,
                blocked: Boolean(state?.note),
            };
        }),
        {
            id: 'voxcpm2' as const,
            label: items[VOXCPM.downloadId]
                ? `${VOXCPM.name} (${formatDownloadSize(items[VOXCPM.downloadId].size)})`
                : VOXCPM.name,
            detail: items[VOXCPM.downloadId]?.note ?? VOXCPM.detail,
            blocked: Boolean(items[VOXCPM.downloadId]?.note),
        },
    ];

    return (
        <fieldset disabled={disabled}>
            <legend className="mb-1 font-medium text-ink">Voice engine</legend>
            {engines.map((engine) => (
                <label
                    key={engine.id}
                    className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-[0.9375rem] has-disabled:cursor-not-allowed"
                >
                    <input
                        type="radio"
                        name="speech-engine"
                        className="mt-1 size-[1.125rem] shrink-0 accent-primary"
                        checked={value === engine.id}
                        disabled={engine.blocked}
                        onChange={() => onChange(engine.id)}
                    />
                    <span>
                        <span
                            className={`block text-base text-ink ${value === engine.id ? 'font-semibold' : 'font-medium'}`}
                        >
                            {engine.label}
                        </span>
                        <span className="block text-gray-600">{engine.detail}</span>
                    </span>
                </label>
            ))}
        </fieldset>
    );
}
