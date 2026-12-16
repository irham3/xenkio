import type { ModelSpec, MusicRemoverModelId } from './types';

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
export const musicDownloadId = (id: MusicRemoverModelId) => `music-${id}`;

export const ACCEPTED_MEDIA_TYPES = 'audio/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.opus,.mp4,.mov,.mkv,.webm,.avi';
