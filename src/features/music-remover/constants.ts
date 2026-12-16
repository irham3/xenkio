import type { ModelSpec, MusicRemoverModelId } from './types';

export const MODEL_SPECS: Record<MusicRemoverModelId, ModelSpec> = {
    gtcrn: {
        id: 'gtcrn',
        label: 'GTCRN · Ultra-Fast (16 kHz Mono)',
        description: 'Lightweight local speech denoiser (~0.5 MB). Great for quick speech cleanup.',
        sampleRate: 16000,
        channels: 1,
        compensate: 1.0,
        url: '/models/gtcrn_simple.onnx',
        bytes: 535_638,
    },
    kimvocal_fp16: {
        id: 'kimvocal_fp16',
        label: 'Kim Vocal 2 FP16 · Balanced (44.1 kHz Stereo)',
        description: 'High-quality MDX-Net vocal/music separation at half the download size (~32 MB).',
        sampleRate: 44100,
        channels: 2,
        compensate: 1.009,
        // A half-precision conversion of Kim Vocal 2 that is published nowhere else, pinned to one commit
        url: 'https://raw.githubusercontent.com/atiohaidar/music_remover/c595fae845c0a7418eacd6e31eeaacef64979b0e/web/models/Kim_Vocal_2_fp16.onnx',
        bytes: 33_398_558,
    },
    kimvocal: {
        id: 'kimvocal',
        label: 'Kim Vocal 2 · Studio Quality (44.1 kHz Stereo)',
        description: 'Full-precision MDX-Net vocal isolation for clean speech extraction (~64 MB).',
        sampleRate: 44100,
        channels: 2,
        compensate: 1.009,
        url: 'https://huggingface.co/seanghay/uvr_models/resolve/6f4fc0cfb0717c9033ffed12471a53008f145b20/Kim_Vocal_2.onnx',
        bytes: 66_759_214,
    },
    vocft: {
        id: 'vocft',
        label: 'UVR-MDX-NET Voc_FT · Fine-Tuned (44.1 kHz Stereo)',
        description: 'Fine-tuned MDX-Net model for challenging background music (~64 MB).',
        sampleRate: 44100,
        channels: 2,
        compensate: 1.021,
        url: 'https://huggingface.co/aaatmy/uvr-mdx-net-onnx/resolve/1d1cf7c799e578a6ba1167c6ecbb010fe4c92649/UVR-MDX-NET-Voc_FT.onnx',
        bytes: 66_762_490,
    },
};

export const MODEL_LIST: ModelSpec[] = [
    MODEL_SPECS.gtcrn,
    MODEL_SPECS.kimvocal_fp16,
    MODEL_SPECS.kimvocal,
    MODEL_SPECS.vocft,
];

/** The download that holds a model, as the download catalogue lists it. */
export const musicDownloadId = (id: MusicRemoverModelId) => `music-${id}`;

export const ACCEPTED_MEDIA_TYPES = 'audio/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.opus,.mp4,.mov,.mkv,.webm,.avi';
