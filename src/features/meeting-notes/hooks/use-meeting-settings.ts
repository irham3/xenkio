'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { DEFAULT_LANGUAGE } from '@/features/speech-to-text/constants';
import { webGpuFeatures } from '@/lib/prefetch';
import { speechModels, summaryModels, type GpuSupport } from '../lib/models';

export const SETTINGS_KEY = 'xenkio-meeting-settings';

export interface MeetingSettings {
    language: string;
    mic: boolean;
    call: boolean;
    live: string;
    final: string;
    notes: string;
    /** Model name in Ollama, used when `notes` is 'ollama'. */
    ollamaModel: string;
    separateSpeakers: boolean;
    speakers: string;
}

const DEFAULTS: MeetingSettings = {
    language: DEFAULT_LANGUAGE,
    mic: true,
    call: false,
    live: 'base',
    final: 'small',
    notes: 'gemma3-1b',
    ollamaModel: '',
    separateSpeakers: true,
    speakers: 'auto',
};

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};
const read = () => localStorage.getItem(SETTINGS_KEY) ?? '{}';

function parse(raw: string): MeetingSettings {
    try {
        const saved = JSON.parse(raw) as Partial<MeetingSettings>;
        const settings = { ...DEFAULTS, ...saved };
        // A model that is no longer offered falls back to the default.
        if (!['qwen3-0.6b', 'gemma3-1b', 'ollama'].includes(settings.notes)) settings.notes = DEFAULTS.notes;
        return settings;
    } catch {
        return DEFAULTS;
    }
}

/** Choices remembered on this device, with the models that suit it. `gpu` is null until checked. */
export function useMeetingSettings() {
    const raw = useSyncExternalStore(subscribe, read, () => '{}');
    const settings = useMemo(() => parse(raw), [raw]);
    const [gpu, setGpu] = useState<GpuSupport | null>(null);

    useEffect(() => {
        let current = true;
        void webGpuFeatures().then((features) => {
            if (current) setGpu({ webgpu: features !== null, f16: features?.has('shader-f16') ?? false });
        });
        return () => {
            current = false;
        };
    }, []);

    const models = useMemo(() => (gpu ? { speech: speechModels(gpu), notes: summaryModels(gpu) } : null), [gpu]);

    const update = (changes: Partial<MeetingSettings>) => {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, ...changes }));
        listeners.forEach((listener) => listener());
    };

    return { settings, update, gpu, models };
}
