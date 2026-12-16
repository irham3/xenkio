'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { DEFAULT_LANGUAGE } from '@/features/speech-to-text/constants';
import { detectDevice } from '@/lib/downloads/device';
import { useBuiltinAI } from './use-builtin-ai';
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
    notes: 'qwen3-0.6b',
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

function choices(raw: string): Partial<MeetingSettings> {
    try {
        return JSON.parse(raw) as Partial<MeetingSettings>;
    } catch {
        return {};
    }
}

/** The saved choices, and for everything not chosen the default that suits this device. */
export function parseSettings(raw: string, gpu: GpuSupport | null): MeetingSettings {
    const saved = choices(raw);
    const settings = { ...DEFAULTS, ...saved };
    // The smaller speech models are much weaker in Indonesian, so start with the best one that runs.
    if (!saved.final && gpu?.webgpu && settings.language.startsWith('id')) settings.final = 'large-v3-turbo';
    // A model that is no longer offered falls back to the default.
    if (!['qwen3-0.6b', 'gemma3-1b', 'qwen3-4b', 'ollama', 'builtin'].includes(settings.notes))
        settings.notes = DEFAULTS.notes;
    return settings;
}

/** Choices remembered on this device, with the models that suit it. `gpu` is null until checked. */
export function useMeetingSettings() {
    const raw = useSyncExternalStore(subscribe, read, () => '{}');
    const [gpu, setGpu] = useState<GpuSupport | null>(null);
    const chosen = useMemo(() => parseSettings(raw, gpu), [raw, gpu]);
    const builtin = useBuiltinAI(chosen.language.split('-')[0]);
    // A saved choice of built-in AI stays saved, but is not used where the browser cannot offer it.
    const settings =
        chosen.notes === 'builtin' && builtin.availability === 'unavailable'
            ? { ...chosen, notes: DEFAULTS.notes }
            : chosen;

    useEffect(() => {
        let current = true;
        void detectDevice().then((device) => {
            if (current) setGpu({ webgpu: device.gpu, f16: device.f16 });
        });
        return () => {
            current = false;
        };
    }, []);

    const models = useMemo(() => (gpu ? { speech: speechModels(gpu), notes: summaryModels(gpu) } : null), [gpu]);

    const update = (changes: Partial<MeetingSettings>) => {
        // Only real choices are saved, so a default can still follow the language.
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...choices(read()), ...changes }));
        listeners.forEach((listener) => listener());
    };

    return { settings, update, gpu, models, builtin };
}
