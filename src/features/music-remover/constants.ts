import type { ModelSpec, MusicRemoverModelId } from './types';

export const ENGINE_CACHE_NAME = 'xenkio-engines-v1';

export const MODEL_SPECS: Record<MusicRemoverModelId, ModelSpec> = {
    gtcrn: {
        id: 'gtcrn',
        label: 'GTCRN · Ultra-Fast (16 kHz Mono)',
        description: 'Lightweight local speech denoiser (~0.5 MB). Great for quick speech cleanup.',
        sampleRate: 16000,
        channels: 1,
        compensate: 1.0,
        sizeLabel: '0.5 MB (Built-in)',
        approxBytes: 535_638,
        localPath: '/models/gtcrn_simple.onnx',
    },
    kimvocal_fp16: {
        id: 'kimvocal_fp16',
        label: 'Kim Vocal 2 FP16 · Balanced (44.1 kHz Stereo)',
        description: 'High-quality MDX-Net vocal/music separation at half the download size (~32 MB).',
        sampleRate: 44100,
        channels: 2,
        compensate: 1.009,
        sizeLabel: '~32 MB',
        approxBytes: 33_400_000,
        url: 'https://raw.githubusercontent.com/atiohaidar/music_remover/main/web/models/Kim_Vocal_2_fp16.onnx',
        cacheKey: 'https://huggingface.co/aaatmy/uvr-mdx-net-onnx/resolve/main/Kim_Vocal_2_fp16.onnx',
    },
    kimvocal: {
        id: 'kimvocal',
        label: 'Kim Vocal 2 · Studio Quality (44.1 kHz Stereo)',
        description: 'Full-precision MDX-Net vocal isolation for clean speech extraction (~64 MB).',
        sampleRate: 44100,
        channels: 2,
        compensate: 1.009,
        sizeLabel: '~64 MB',
        approxBytes: 66_760_000,
        url: 'https://huggingface.co/seanghay/uvr_models/resolve/main/Kim_Vocal_2.onnx',
        cacheKey: 'https://huggingface.co/seanghay/uvr_models/resolve/main/Kim_Vocal_2.onnx',
    },
    vocft: {
        id: 'vocft',
        label: 'UVR-MDX-NET Voc_FT · Fine-Tuned (44.1 kHz Stereo)',
        description: 'Fine-tuned MDX-Net model for challenging background music (~64 MB).',
        sampleRate: 44100,
        channels: 2,
        compensate: 1.021,
        sizeLabel: '~64 MB',
        approxBytes: 66_760_000,
        url: 'https://huggingface.co/aaatmy/uvr-mdx-net-onnx/resolve/main/UVR-MDX-NET-Voc_FT.onnx',
        cacheKey: 'https://huggingface.co/aaatmy/uvr-mdx-net-onnx/resolve/main/UVR-MDX-NET-Voc_FT.onnx',
    },
};

export const MODEL_LIST: ModelSpec[] = [
    MODEL_SPECS.gtcrn,
    MODEL_SPECS.kimvocal_fp16,
    MODEL_SPECS.kimvocal,
    MODEL_SPECS.vocft,
];

export const ACCEPTED_MEDIA_TYPES = 'audio/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.opus,.mp4,.mov,.mkv,.webm,.avi';
