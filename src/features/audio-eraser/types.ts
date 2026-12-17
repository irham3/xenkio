import type { StemModelId } from '@/features/music-remover/types';

/** The two models that split a mix into voice and music, and the two that also split the music. */
export type EraserModelId = 'umx' | 'roformer' | StemModelId;

export type LayerGroup = 'voice' | 'noise' | 'music';

export type LayerId = 'voice' | 'noise' | 'music' | 'drums' | 'bass' | 'other';

/** One part of the sound. At full volume all layers add up to the original. */
export interface Layer {
    id: LayerId;
    group: LayerGroup;
    label: string;
    hint: string;
    /** One array per channel; a single array is played on both sides. */
    channels: Float32Array[];
}

export interface Separation {
    layers: Layer[];
    original: Float32Array[];
    sampleRate: number;
    provider: string;
}

export type ExportKind = 'video' | 'wav' | 'mp3';
