/**
 * VoxCPM2 (OpenBMB, Apache-2.0): 2 billion parameters, 30 languages including Indonesian, 48 kHz. This is a
 * community ONNX port for WebGPU with 4-bit weights and no voice cloning.
 */
export const VOXCPM_REPO = 'danyalmalik/VoxCPM2-ONNX-WebGPU';
/** Pinned, so a later change to the repository cannot change what people download. */
export const VOXCPM_REVISION = '4b9c4acdf2e6caa718be098c7e1080a25554e294';

export const VOXCPM = {
    downloadId: 'tts-voxcpm2',
    name: 'VoxCPM2 voices',
    detail: 'Speaks 30 languages, Indonesian among them. Needs WebGPU and about 3 GB of free memory, and takes a few minutes to load the first time. After that it makes speech about as fast as it plays, so there can be short pauses. Numbers and rare words are sometimes misread.',
    /** The graphs of one speech, in the order they are loaded. */
    graphs: {
        textEmbed: ['onnx/text_embed_q4.onnx', 94_013_799],
        bridge: ['onnx/bridge_q4.onnx', 9_209_030],
        featEncoder: ['onnx/feat_encoder_q4.onnx', 165_510_260],
        ditStep: ['onnx/dit_step_q4.onnx', 136_039_200],
        vaeDecoder: ['onnx/vae_decoder_q4c8.onnx', 51_935_118],
        residualLm: ['onnx/residual_lm_q4.onnx', 236_262_053],
        baseLm: ['onnx/base_lm_q4.onnx', 860_667_961],
    },
    textFiles: [
        ['config.json', 4_336],
        ['tokenizer.json', 3_676_772],
        ['tokenizer_config.json', 5_059],
    ],
} as const;

export type VoxGraphName = keyof typeof VOXCPM.graphs;

/**
 * Without a description the model picks a new voice for every sentence. A short description in brackets at the
 * start of the text, which the model was trained on, keeps one voice throughout.
 */
export const VOXCPM_VOICES = {
    woman: { label: 'Woman, bright and gentle', prompt: '(A young woman, bright and gentle voice)' },
    man: { label: 'Man, deep and calm', prompt: '(A deep-voiced adult man, calm and steady)' },
    open: { label: 'Let the model choose', prompt: '' },
} as const;

export type VoxVoice = keyof typeof VOXCPM_VOICES;

export interface VoxRequest {
    chunks: string[];
    voice: VoxVoice;
    seed: number;
}

export type VoxResponse =
    | { type: 'status'; text: string }
    | { type: 'audio'; samples: Float32Array<ArrayBuffer>; rate: number }
    | { type: 'done' }
    | { type: 'error'; error: string };
