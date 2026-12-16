/** Segment Anything models, both Apache-2.0. */
export type CutModelId = 'light' | 'quality';

interface CutModel {
    downloadId: string;
    label: string;
    detail: string;
    repo: string;
    revision: string;
    configBytes: number;
    /** Bytes of the vision encoder and the mask decoder, by the precision each device uses. */
    bytes: Record<'fp16' | 'q8', [number, number]>;
}

export const CUT_MODELS: Record<CutModelId, CutModel> = {
    light: {
        downloadId: 'sam-light',
        label: 'SlimSAM (light)',
        detail: 'Quick to download and to run. Good for clear objects.',
        repo: 'Xenova/slimsam-77-uniform',
        revision: '5850ab45f587c112167512ffef949107115e26a0',
        configBytes: 379,
        bytes: { fp16: [12_170_657, 8_550_118], q8: [8_882_165, 4_903_810] },
    },
    quality: {
        downloadId: 'sam-quality',
        label: 'SAM ViT-B (quality)',
        detail: 'Finer masks. A large download, and slow without a graphics card.',
        repo: 'Xenova/sam-vit-base',
        revision: 'e9ff25bcbb89d0be0758fcdf28e91193bb7eb6e9',
        configBytes: 440,
        bytes: { fp16: [180_194_619, 8_550_118], q8: [101_088_469, 4_903_810] },
    },
};

export const CUT_MODEL_IDS = Object.keys(CUT_MODELS) as CutModelId[];
