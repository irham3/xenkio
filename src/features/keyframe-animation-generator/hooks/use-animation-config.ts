'use client';

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { midpointOfLargestGap } from '@/features/gradient-generator/lib/positions';
import { AnimationConfig, PresetAnimation } from '../types';
import { DEFAULT_CONFIG } from '../constants';
import { createKeyframe, createProperty } from '../lib/animation';

export type UpdateConfig = <K extends keyof Omit<AnimationConfig, 'keyframes'>>(
    key: K,
    value: AnimationConfig[K],
) => void;

/** `replay` must be stable; it runs after a preset is loaded. */
export function useAnimationConfig(replay: () => void) {
    const [config, setConfig] = useState<AnimationConfig>(DEFAULT_CONFIG);
    const [expandedKeyframes, setExpandedKeyframes] = useState<Set<string>>(
        new Set(config.keyframes.map((kf) => kf.id)),
    );

    const loadPreset = useCallback(
        (preset: PresetAnimation) => {
            setConfig({
                ...preset.config,
                name: preset.name.toLowerCase().replace(/\s+/g, '-'),
            });
            setExpandedKeyframes(new Set(preset.config.keyframes.map((kf) => kf.id)));
            replay();
            toast.success(`Loaded preset: ${preset.name}`);
        },
        [replay],
    );

    const addKeyframe = useCallback(() => {
        const newKf = createKeyframe(midpointOfLargestGap(config.keyframes.map((kf) => kf.offset)));
        setConfig((prev) => ({ ...prev, keyframes: [...prev.keyframes, newKf] }));
        setExpandedKeyframes((prev) => new Set([...prev, newKf.id]));
    }, [config.keyframes]);

    const removeKeyframe = useCallback((id: string) => {
        setConfig((prev) => ({
            ...prev,
            keyframes: prev.keyframes.filter((kf) => kf.id !== id),
        }));
        setExpandedKeyframes((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
        });
    }, []);

    const updateKeyframeOffset = useCallback((id: string, offset: number) => {
        setConfig((prev) => ({
            ...prev,
            keyframes: prev.keyframes.map((kf) => (kf.id === id ? { ...kf, offset } : kf)),
        }));
    }, []);

    const addProperty = useCallback((keyframeId: string) => {
        setConfig((prev) => ({
            ...prev,
            keyframes: prev.keyframes.map((kf) =>
                kf.id === keyframeId ? { ...kf, properties: [...kf.properties, createProperty()] } : kf,
            ),
        }));
    }, []);

    const removeProperty = useCallback((keyframeId: string, propId: string) => {
        setConfig((prev) => ({
            ...prev,
            keyframes: prev.keyframes.map((kf) =>
                kf.id === keyframeId ? { ...kf, properties: kf.properties.filter((p) => p.id !== propId) } : kf,
            ),
        }));
    }, []);

    const updateProperty = useCallback(
        (keyframeId: string, propId: string, field: 'property' | 'value', val: string) => {
            setConfig((prev) => ({
                ...prev,
                keyframes: prev.keyframes.map((kf) =>
                    kf.id === keyframeId
                        ? {
                              ...kf,
                              properties: kf.properties.map((p) => (p.id === propId ? { ...p, [field]: val } : p)),
                          }
                        : kf,
                ),
            }));
        },
        [],
    );

    const toggleKeyframeExpand = useCallback((id: string) => {
        setExpandedKeyframes((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const updateConfig = useCallback(
        <K extends keyof Omit<AnimationConfig, 'keyframes'>>(key: K, value: AnimationConfig[K]) => {
            setConfig((prev) => ({ ...prev, [key]: value }));
        },
        [],
    );

    return {
        config,
        expandedKeyframes,
        loadPreset,
        addKeyframe,
        removeKeyframe,
        updateKeyframeOffset,
        addProperty,
        removeProperty,
        updateProperty,
        toggleKeyframeExpand,
        updateConfig,
    };
}
