import type { BackendMode, ModelSpec, MusicRemoverModelId, StemModelId } from './types';

// Weights with a licence on their model card, pinned to one commit.
const UMX =
    'https://huggingface.co/MixDirective/open-unmix-umxhq-vocals-onnx/resolve/e06097d3193a4c3168b5ddd2a479a680b1176c16';
const ROFORMER =
    'https://huggingface.co/musetric/mel-band-roformer-duality-student-onnx/resolve/741b477ba585290d0a5ca6310ad44230be544c62';

export const MODEL_SPECS: Record<MusicRemoverModelId, ModelSpec> = {
    gtcrn: {
        id: 'gtcrn',
        label: 'GTCRN · Ultra-Fast (16 kHz Mono)',
        description: 'Lightweight local speech denoiser (~0.5 MB). Great for quick speech cleanup.',
        sampleRate: 16000,
        channels: 1,
        files: [{ url: '/models/gtcrn_simple.onnx', bytes: 535_638 }],
    },
    umx: {
        id: 'umx',
        label: 'Open-Unmix · Light (44.1 kHz Stereo)',
        description: 'Keeps vocals and runs on any browser (~36 MB). Some music stays audible.',
        sampleRate: 44100,
        channels: 2,
        files: [{ url: `${UMX}/model.onnx`, bytes: 35_623_512 }],
    },
    roformer: {
        id: 'roformer',
        label: 'Mel-Band RoFormer · Best Quality (44.1 kHz Stereo)',
        description: 'Much cleaner vocal separation (~219 MB). Needs a browser with WebGPU.',
        sampleRate: 44100,
        channels: 2,
        requiresWebGpu: true,
        files: [
            { url: `${ROFORMER}/duality_student_core_t1100.onnx`, bytes: 5_539_495 },
            { url: `${ROFORMER}/duality_student_core_t1100.onnx.data`, bytes: 213_244_940 },
        ],
    },
};

export const MODEL_LIST: ModelSpec[] = [MODEL_SPECS.gtcrn, MODEL_SPECS.umx, MODEL_SPECS.roformer];

/** The download that holds a model, as the download catalogue lists it. */
export const musicDownloadId = (id: MusicRemoverModelId | StemModelId) => `music-${id}`;

/** The order both four-stem models answer in. */
export const STEMS = ['drums', 'bass', 'other', 'vocals'] as const;

const umxStem = (stem: string, revision: string, bytes: number) => ({
    url: `https://huggingface.co/MixDirective/open-unmix-umxhq-${stem}-onnx/resolve/${revision}/model.onnx`,
    bytes,
});

export interface StemModel extends ModelSpec {
    id: StemModelId;
    /** Processing time per second of audio, measured on a 2024 laptop. */
    speed: Record<BackendMode, number>;
}

export const STEM_MODELS: Record<StemModelId, StemModel> = {
    'stems-umx': {
        id: 'stems-umx',
        label: 'Open-Unmix (light)',
        description: 'Quick on any computer. Some instruments leak between the stems.',
        sampleRate: 44100,
        channels: 2,
        speed: { wasm: 0.2, webgpu: 0.25 },
        // One network per stem, in the order of STEMS
        files: [
            umxStem('drums', '47785d6b58acbda9a4db7f37f63703ac512e45aa', 35_623_507),
            umxStem('bass', '1e980d2915fe2c822925b2608d6d8e815d8d90e2', 35_623_502),
            umxStem('other', '5b743f7c74e1949ab43ba12077b357850bc75754', 35_623_507),
            MODEL_SPECS.umx.files[0],
        ],
    },
    'stems-htdemucs': {
        id: 'stems-htdemucs',
        label: 'HTDemucs (best quality)',
        description: 'Much cleaner stems. Slow without a graphics card.',
        sampleRate: 44100,
        channels: 2,
        speed: { wasm: 2, webgpu: 0.4 },
        files: [
            {
                url: 'https://huggingface.co/smank/htdemucs-onnx/resolve/fb1fd25aa6260c253d86bbb4aa26b73aebc79f10/htdemucs.onnx',
                bytes: 304_321_552,
            },
        ],
    },
};

export const STEM_MODEL_LIST: StemModel[] = [STEM_MODELS['stems-umx'], STEM_MODELS['stems-htdemucs']];

export const ACCEPTED_MEDIA_TYPES = 'audio/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.opus,.mp4,.mov,.mkv,.webm,.avi';
