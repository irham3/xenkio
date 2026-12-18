/**
 * Every model and engine this app downloads separately from its pages: the one list that tool pages,
 * My desk and the engine loaders read. Sizes are the bytes each file takes in the browser cache.
 * Versions in the addresses are checked against package.json by catalog.test.ts.
 */
import { DOWNLOAD_ID, ENGINE_BASE } from '@/features/office-to-pdf/lib/engine';
import { EMBEDDERS } from '@/features/chat-pdf/models';
import { DEPTH_MODELS, DEPTH_REPO, DEPTH_REVISION, type DepthModelId } from '@/features/depth-photo/lib/models';
import { TRANSLATION_MODELS } from '@/features/translator/models';
import { NAME_MODELS, type NameModel } from '@/features/pii-scrubber/models';
import { CUT_MODELS, type CutModelId } from '@/features/click-to-cut/lib/models';
import { BG_MODELS } from '@/features/background-remover/constants';
import { HARMONIZE_MODEL } from '@/features/photo-compositor/constants';
import type { BgModelId } from '@/features/background-remover/types';
import { YUNET_URL } from '@/features/face-anonymizer/lib/model';
import {
    FACE_MESH_DOWNLOAD,
    FACE_MESH_MODEL_BYTES,
    FACE_MESH_MODEL_URL,
    FACE_MESH_WASM_DIR,
    FACE_MESH_WASM_FILES,
} from '@/lib/face-landmarks/landmarker';
import { OPEN_EYES_DOWNLOAD, OPEN_EYES_MODELS } from '@/features/fix-closed-eyes/lib/open-eyes/models';
import { UPSCALE_MODELS } from '@/features/image-upscaler/constants';
import type { UpscaleModelId } from '@/features/image-upscaler/types';
import { FIX_ORDER, FIXES } from '@/features/photo-fix/constants';
import { COLOR_CHOICES, COLOR_MODELS } from '@/features/colorize-photo/constants';
import type { ColorModelId } from '@/features/colorize-photo/types';
import type { FixId } from '@/features/photo-fix/types';
import { ERASE_MODELS } from '@/features/object-eraser/constants';
import { DIFFUSION, EXTEND_MODELS } from '@/features/extend-photo/constants';
import { SKETCH, SKETCH_DOWNLOAD_ID } from '@/features/sketch-to-image/constants';
import type { EraseModelId } from '@/features/object-eraser/types';
import { MEETING_REPOS } from '@/features/meeting-notes/lib/models';
import { KOKORO_MODELS, KOKORO_REPO, KOKORO_VOICES, type KokoroSize } from '@/features/text-to-speech/kokoro';
import { VOXCPM, VOXCPM_REPO, VOXCPM_REVISION } from '@/features/text-to-speech/voxcpm';
import { MODEL_LIST as MUSIC_MODELS, musicDownloadId, STEM_MODEL_LIST } from '@/features/music-remover/constants';
import type { ModelSpec as MusicModel } from '@/features/music-remover/types';
import { MODELS as SLOW_MOTION_MODELS } from '@/features/slow-motion/constants';
import type { ModelId as SlowMotionModelId } from '@/features/slow-motion/types';
import { OCR_LANGUAGES } from '@/features/pdf-to-word/utils/ocr-languages';
import { WHISPER_MODELS, type WhisperModelId } from '@/features/speech-to-text/constants';
import { TOKENIZERS, tokenizerDownloadId } from '@/features/token-counter/tokenizers';
import { enginePath } from '@/lib/engine-path';
import {
    DOCUMENT_PACKAGES,
    DOCUMENT_SCRIPTS,
    engineFiles,
    MARKITDOWN_PACKAGES,
    PDF_SCRIPTS,
    PDF_TO_WORD_PACKAGES,
    RUNNER_FILES,
} from './python';
import {
    MATH_MODEL_IDS,
    MATH_MODELS,
    mathDownloadId,
    mathModelUrls,
    type MathModelId,
} from '@/features/math-ocr/lib/models';

export interface DownloadFile {
    url: string;
    bytes: number;
    /** A second host for the same bytes, tried when the first fails. Saved under `url`. */
    mirror?: string;
}

/** What this browser can run; model weights and engine builds are picked from it. */
export interface Device {
    gpu: boolean;
    f16: boolean;
    simd: boolean;
    relaxedSimd: boolean;
}

export type DownloadGroup = 'Pictures' | 'Text reading' | 'Video and audio' | 'Documents and data' | 'The app';

export const DOWNLOAD_GROUPS: DownloadGroup[] = [
    'Pictures',
    'Text reading',
    'Video and audio',
    'Documents and data',
    'The app',
];

export interface DownloadItem {
    id: string;
    name: string;
    /** What it is for, one short line. */
    purpose: string;
    group: DownloadGroup;
    /** Listed only where asked for: its file list comes over the network. */
    onRequest?: boolean;
    /** Set when some devices cannot run it. */
    unavailable?: (device: Device) => string | null;
    files: (device: Device) => DownloadFile[] | Promise<DownloadFile[]>;
}

export const FFMPEG_CORE_VERSION = '0.12.9';
export const ORT_VERSION = '1.22.0-dev.20250409-89f8206ba4';
export const TRANSFORMERS_VERSION = '3.8.1';
/** The music remover's own, newer runtime. */
export const MUSIC_ORT_VERSION = '1.31.1';

/** The Chinese, Japanese and Hindi data need Tesseract's full core. */
export const NEEDS_FULL_CORE = /\b(chi_sim|jpn|hin)\b/;

const JSDELIVR = 'https://cdn.jsdelivr.net/npm';

const runtimeFiles = (base: string): DownloadFile[] => [
    { url: `${base}ort-wasm-simd-threaded.jsep.mjs`, bytes: 44_484 },
    { url: `${base}ort-wasm-simd-threaded.jsep.wasm`, bytes: 21_596_019 },
];
const ORT_RUNTIME = runtimeFiles(`${JSDELIVR}/onnxruntime-web@${ORT_VERSION}/dist/`);
const TRANSFORMERS_RUNTIME = runtimeFiles(`${JSDELIVR}/@huggingface/transformers@${TRANSFORMERS_VERSION}/dist/`);

const MUSIC_RUNTIME: DownloadFile[] = [
    { url: `${JSDELIVR}/onnxruntime-web@${MUSIC_ORT_VERSION}/dist/ort-wasm-simd-threaded.asyncify.mjs`, bytes: 53_457 },
    {
        url: `${JSDELIVR}/onnxruntime-web@${MUSIC_ORT_VERSION}/dist/ort-wasm-simd-threaded.asyncify.wasm`,
        bytes: 28_747_738,
    },
];

const vendor = (folder: string, files: [string, number][]): DownloadFile[] =>
    files.map(([file, bytes]) => ({ url: enginePath(`/vendor/${folder}/${file}`), bytes }));

const huggingFace = (repo: string, revision: string, files: [string, number][]): DownloadFile[] =>
    files.map(([file, bytes]) => ({ url: `https://huggingface.co/${repo}/resolve/${revision}/${file}`, bytes }));

// Background removal. The worker runs 16-bit weights on the GPU and 8-bit weights on the CPU.
function backgroundFiles(modelId: BgModelId): DownloadFile[] {
    const { repo, revision } = BG_MODELS[modelId];
    const files: Record<BgModelId, [string, number][]> = {
        standard: [
            ['config.json', 27],
            ['preprocessor_config.json', 283],
            ['onnx/model_quantized.onnx', 44_315_205],
        ],
        detailed: [
            ['config.json', 82],
            ['preprocessor_config.json', 350],
            ['onnx/model_fp16.onnx', 123_210_389],
        ],
    };
    return [...huggingFace(repo, revision, files[modelId]), ...TRANSFORMERS_RUNTIME];
}

const mathModel = (id: MathModelId): DownloadItem => ({
    id: mathDownloadId(id),
    name: MATH_MODELS[id].label,
    purpose: 'Reads a printed formula as LaTeX',
    group: 'Text reading',
    files: () => {
        const urls = mathModelUrls(id);
        const { encoder, decoder, tokenizer } = MATH_MODELS[id].files;
        return [
            { url: urls.encoder, bytes: encoder },
            { url: urls.decoder, bytes: decoder },
            { url: urls.tokenizer, bytes: tokenizer },
            ...ORT_RUNTIME,
        ];
    },
});

const background = (modelId: BgModelId, name: string, purpose: string): DownloadItem => ({
    id: `bg-${modelId}`,
    name,
    purpose,
    group: 'Pictures',
    unavailable: BG_MODELS[modelId].requiresWebGpu
        ? (device) => (device.f16 ? null : 'Needs a browser with WebGPU (16-bit)')
        : undefined,
    files: () => backgroundFiles(modelId),
});

const depth = (id: DepthModelId): DownloadItem => {
    const model = DEPTH_MODELS[id];
    return {
        id: model.downloadId,
        name: `Depth model (${model.label.toLowerCase()})`,
        purpose: 'Makes depth maps and 3D photos',
        group: 'Pictures',
        unavailable:
            model.device === 'webgpu'
                ? (device) => (device.f16 ? null : 'Needs a browser with WebGPU (16-bit)')
                : undefined,
        files: () => [
            ...huggingFace(DEPTH_REPO, DEPTH_REVISION, [
                ['config.json', 38],
                ['preprocessor_config.json', 461],
                [model.file, model.bytes],
            ]),
            ...TRANSFORMERS_RUNTIME,
        ],
    };
};

const segment = (id: CutModelId): DownloadItem => {
    const model = CUT_MODELS[id];
    return {
        id: model.downloadId,
        name: `${model.label} selection model`,
        purpose: 'Cuts out the object you click',
        group: 'Pictures',
        files: (device) => {
            const [encoder, decoder] = model.bytes[device.f16 ? 'fp16' : 'q8'];
            const suffix = device.f16 ? '_fp16' : '_quantized';
            return [
                ...huggingFace(model.repo, model.revision, [
                    ['config.json', model.configBytes],
                    ['preprocessor_config.json', 466],
                    [`onnx/vision_encoder${suffix}.onnx`, encoder],
                    [`onnx/prompt_encoder_mask_decoder${suffix}.onnx`, decoder],
                ]),
                ...TRANSFORMERS_RUNTIME,
            ];
        },
    };
};

const upscale = (modelId: UpscaleModelId): DownloadItem => {
    const model = UPSCALE_MODELS[modelId];
    return {
        id: `upscale-${modelId}`,
        name: `${model.label} upscaling model`,
        purpose: model.hint,
        group: 'Pictures',
        files: () => [{ url: model.url, bytes: model.bytes }, ...ORT_RUNTIME],
    };
};

const erase = (modelId: EraseModelId): DownloadItem => {
    const model = ERASE_MODELS[modelId];
    return {
        id: `erase-${modelId}`,
        name: `${model.label} eraser model`,
        purpose: model.hint,
        group: 'Pictures',
        files: () => [{ url: model.url, bytes: model.bytes }, ...ORT_RUNTIME],
    };
};

const needsWebGpu = (device: Device) => (device.gpu ? null : 'Needs a browser with WebGPU');

const extendBest: DownloadItem = {
    id: EXTEND_MODELS.best.downloadId,
    name: 'Best extend photo model',
    purpose: 'Stable Diffusion Inpainting: draws new scenery around a photo',
    group: 'Pictures',
    unavailable: needsWebGpu,
    files: () => [
        DIFFUSION.unet,
        DIFFUSION.encoder,
        DIFFUSION.decoder,
        DIFFUSION.prompt,
        DIFFUSION.negativePrompt,
        ...ORT_RUNTIME,
    ],
};

const sketchToImage: DownloadItem = {
    id: SKETCH_DOWNLOAD_ID,
    name: 'Sketch to image model',
    purpose: 'Stable Diffusion Inpainting with its text encoder: turns a drawing and a description into a picture',
    group: 'Pictures',
    unavailable: needsWebGpu,
    files: () => [
        SKETCH.unet,
        SKETCH.encoder,
        SKETCH.decoder,
        SKETCH.textEncoder,
        SKETCH.vocab,
        SKETCH.merges,
        ...ORT_RUNTIME,
    ],
};

const slowMotion = (modelId: SlowMotionModelId): DownloadItem => {
    const model = SLOW_MOTION_MODELS[modelId];
    return {
        id: model.downloadId,
        name: `${model.label} slow motion model`,
        purpose: 'Draws the frames in between for slow motion and smoother video',
        group: 'Video and audio',
        files: () => [{ url: model.url, bytes: model.bytes }, ...ORT_RUNTIME],
    };
};

const photoFix = (fixId: FixId): DownloadItem => {
    const fix = FIXES[fixId];
    return {
        id: fix.downloadId,
        name: `${fix.label} photo fix model`,
        purpose: fix.hint,
        group: 'Pictures',
        files: () => [{ url: fix.url, bytes: fix.bytes }, ...MUSIC_RUNTIME],
    };
};

const colorize = (modelId: ColorModelId): DownloadItem => {
    const model = COLOR_MODELS[modelId];
    return {
        id: model.downloadId,
        name: `${model.label} colouring model`,
        purpose: model.hint,
        group: 'Pictures',
        files: () => [{ url: model.url, bytes: model.bytes }, ...MUSIC_RUNTIME],
    };
};

const musicRemover = (model: MusicModel, task = 'music removal'): DownloadItem => ({
    id: musicDownloadId(model.id),
    name: `${model.label} ${task} model`,
    purpose: model.description,
    group: 'Video and audio',
    unavailable: model.requiresWebGpu
        ? (device) => (device.f16 ? null : 'Needs a browser with WebGPU (16-bit)')
        : undefined,
    files: () => [...model.files, ...MUSIC_RUNTIME],
});

const WHISPER_TEXT: Record<WhisperModelId, [string, number][]> = {
    fast: [
        ['config.json', 2_243],
        ['generation_config.json', 3_832],
        ['preprocessor_config.json', 339],
        ['tokenizer_config.json', 282_682],
        ['tokenizer.json', 2_480_466],
    ],
    accurate: [
        ['config.json', 2_227],
        ['generation_config.json', 3_893],
        ['preprocessor_config.json', 339],
        ['tokenizer_config.json', 282_683],
        ['tokenizer.json', 2_480_466],
    ],
};

// With WebGPU: full-precision encoder and 4-bit decoder. Without: 8-bit both.
const WHISPER_WEIGHTS: Record<WhisperModelId, { gpu: [number, number]; cpu: [number, number] }> = {
    fast: { gpu: [82_468_078, 123_602_419], cpu: [23_201_314, 53_693_315] },
    accurate: { gpu: [352_825_870, 233_149_327], cpu: [92_326_160, 156_750_845] },
};

const whisper = (modelId: WhisperModelId, name: string, purpose: string): DownloadItem => ({
    id: `whisper-${modelId}`,
    name,
    purpose,
    group: 'Video and audio',
    files: (device) => {
        const [encoder, decoder] = WHISPER_WEIGHTS[modelId][device.gpu ? 'gpu' : 'cpu'];
        const weights: [string, number][] = device.gpu
            ? [
                  ['onnx/encoder_model.onnx', encoder],
                  ['onnx/decoder_model_merged_q4.onnx', decoder],
              ]
            : [
                  ['onnx/encoder_model_quantized.onnx', encoder],
                  ['onnx/decoder_model_merged_quantized.onnx', decoder],
              ];
        return [
            ...huggingFace(WHISPER_MODELS[modelId].repo, 'main', [...WHISPER_TEXT[modelId], ...weights]),
            ...TRANSFORMERS_RUNTIME,
        ];
    },
});

// The Meeting Notes models. Their files are the ones transformers.js asks for with the dtype set in
// src/features/meeting-notes/lib/models.ts.
const modelFiles = (repo: string, files: [string, number][]): DownloadFile[] => [
    ...huggingFace(repo, 'main', files),
    ...TRANSFORMERS_RUNTIME,
];

const kokoro = (size: KokoroSize): DownloadItem => {
    const { downloadId, name, device, file, bytes } = KOKORO_MODELS[size];
    return {
        id: downloadId,
        name,
        purpose: 'Reads English text aloud with six natural voices',
        group: 'Video and audio',
        unavailable: device === 'webgpu' ? needsWebGpu : undefined,
        files: () =>
            modelFiles(KOKORO_REPO, [
                ['config.json', 44],
                ['tokenizer.json', 3_497],
                ['tokenizer_config.json', 113],
                [file, bytes],
                ...Object.keys(KOKORO_VOICES).map((voice): [string, number] => [`voices/${voice}.bin`, 522_240]),
            ]),
    };
};

const voxcpm = (): DownloadItem => ({
    id: VOXCPM.downloadId,
    name: VOXCPM.name,
    purpose: 'Reads text aloud in 30 languages, Indonesian included',
    group: 'Video and audio',
    unavailable: needsWebGpu,
    files: () => [
        ...huggingFace(
            VOXCPM_REPO,
            VOXCPM_REVISION,
            [...VOXCPM.textFiles, ...Object.values(VOXCPM.graphs)].map(([file, bytes]): [string, number] => [
                file,
                bytes,
            ]),
        ),
        ...MUSIC_RUNTIME,
    ],
});

const nameModel = (model: NameModel, files: [string, number][]): DownloadItem => ({
    id: model.downloadId,
    name: model.label,
    purpose: 'Finds person names for the PII scrubber',
    group: 'Documents and data',
    files: () => [...huggingFace(model.repo, model.revision, files), ...TRANSFORMERS_RUNTIME],
});

const NAME_DOWNLOADS: DownloadItem[] = [
    nameModel(NAME_MODELS[0], [
        ['config.json', 965],
        ['tokenizer.json', 669_021],
        ['tokenizer_config.json', 1_335],
        ['onnx/model_quantized.onnx', 65_772_734],
    ]),
    nameModel(NAME_MODELS[1], [
        ['config.json', 999],
        ['tokenizer.json', 668_923],
        ['tokenizer_config.json', 385],
        ['onnx/model_quantized.onnx', 108_952_255],
    ]),
];

const MEETING_DOWNLOADS: DownloadItem[] = [
    {
        id: 'whisper-turbo',
        name: 'Most accurate speech model',
        purpose: 'Whisper large turbo: meeting transcripts, needs a recent GPU',
        group: 'Video and audio',
        unavailable: needsWebGpu,
        files: () =>
            modelFiles(MEETING_REPOS.turbo, [
                ['config.json', 1_332],
                ['generation_config.json', 3_897],
                ['preprocessor_config.json', 340],
                ['tokenizer_config.json', 282_843],
                ['tokenizer.json', 2_480_617],
                ['onnx/encoder_model_q4.onnx', 424_942_775],
                ['onnx/decoder_model_merged_q4.onnx', 334_147_222],
            ]),
    },
    {
        id: 'voice',
        name: 'Voice matching model',
        purpose: 'Tells the speakers in a meeting apart',
        group: 'Video and audio',
        files: () =>
            modelFiles(MEETING_REPOS.voice, [
                ['config.json', 38],
                ['preprocessor_config.json', 371],
                ['onnx/model.onnx', 26_535_549],
            ]),
    },
    {
        id: 'notes-qwen',
        name: 'Light text model',
        purpose: 'Qwen3 0.6B: short meeting notes and Writing Assist',
        group: 'Documents and data',
        unavailable: needsWebGpu,
        files: (device) =>
            modelFiles(MEETING_REPOS.qwen, [
                ['config.json', 912],
                ['generation_config.json', 219],
                ['tokenizer_config.json', 10_369],
                ['tokenizer.json', 9_117_040],
                device.f16 ? ['onnx/model_q4f16.onnx', 569_789_750] : ['onnx/model_q4.onnx', 919_096_585],
            ]),
    },
    {
        id: 'notes-gemma',
        name: 'Balanced text model',
        purpose: 'Gemma 3 1B: meeting notes, better Indonesian',
        group: 'Documents and data',
        unavailable: needsWebGpu,
        files: () =>
            modelFiles(MEETING_REPOS.gemma, [
                ['config.json', 1_975],
                ['generation_config.json', 244],
                ['tokenizer_config.json', 2_327],
                ['tokenizer.json', 20_323_013],
                ['onnx/model_q4.onnx', 347_363],
                ['onnx/model_q4.onnx_data', 859_106_816],
            ]),
    },
    {
        id: 'notes-qwen-large',
        name: 'Best text model',
        purpose: 'Qwen3 4B: the most reliable notes and rewrites, needs a recent GPU',
        group: 'Documents and data',
        unavailable: (device) => (device.gpu && device.f16 ? null : 'Needs a recent GPU with WebGPU'),
        files: () =>
            modelFiles(MEETING_REPOS.qwenLarge, [
                ['config.json', 1_834],
                ['generation_config.json', 247],
                ['tokenizer_config.json', 4_047],
                ['tokenizer.json', 9_117_040],
                ['onnx/model_q4f16.onnx', 437_655],
                ['onnx/model_q4f16.onnx_data', 2_094_347_264],
                ['onnx/model_q4f16.onnx_data_1', 794_787_840],
            ]),
    },
];

const TESSDATA_BYTES: Record<string, number> = {
    ara: 1_661_906,
    chi_sim: 1_718_768,
    deu: 1_333_102,
    eng: 2_952_873,
    fra: 707_406,
    hin: 1_389_692,
    ind: 1_194_182,
    jpn: 2_030_256,
    kor: 1_572_336,
    rus: 2_679_598,
    spa: 2_100_190,
};

// The same choice tesseract.js makes when it picks a core from /vendor/tesseract.
function tesseractCore(device: Device, full: boolean): DownloadFile {
    const level = device.relaxedSimd ? '-relaxedsimd' : device.simd ? '-simd' : '';
    const sizes: Record<string, [lstm: number, full: number]> = {
        '-relaxedsimd': [3_905_767, 4_697_227],
        '-simd': [3_899_472, 4_690_932],
        '': [3_896_484, 4_687_944],
    };
    return {
        url: enginePath(`/vendor/tesseract/tesseract-core${level}${full ? '' : '-lstm'}.wasm.js`),
        bytes: sizes[level][full ? 1 : 0],
    };
}

const ocr = ({ value, label }: { value: string; label: string }): DownloadItem => ({
    id: `ocr-${value}`,
    name: `${label} reading`,
    purpose: 'Reads text in scans and pictures',
    group: 'Text reading',
    files: (device) => [
        { url: enginePath('/vendor/tesseract/worker.min.js'), bytes: 111_307 },
        tesseractCore(device, NEEDS_FULL_CORE.test(value)),
        ...value.split('+').map((lang) => ({
            url: `${JSDELIVR}/@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`,
            bytes: TESSDATA_BYTES[lang],
        })),
    ],
});

/**
 * OCR-B data trained for passport machine readable zones (github.com/Shreeshrii/tessdata_ocrb, Apache-2.0),
 * pinned to one commit. Tesseract's own English data misreads the MRZ filler `<` as C, L or K.
 */
export const MRZ_LANGUAGE = 'ocrb_int';
export const MRZ_LANG_PATH =
    'https://cdn.jsdelivr.net/gh/Shreeshrii/tessdata_ocrb@9135a9e9db502db1b3e983da39bc21ba83bbab47';

const mrzOcr: DownloadItem = {
    id: `ocr-${MRZ_LANGUAGE}`,
    name: 'Passport MRZ reading',
    purpose: 'Reads the two code lines at the bottom of a passport',
    group: 'Text reading',
    files: (device) => [
        { url: enginePath('/vendor/tesseract/worker.min.js'), bytes: 111_307 },
        tesseractCore(device, false),
        { url: `${MRZ_LANG_PATH}/${MRZ_LANGUAGE}.traineddata`, bytes: 1_453_578 },
    ],
};

const ffmpegCore = (file: string, bytes: number): DownloadFile => ({
    url: `${JSDELIVR}/@ffmpeg/core@${FFMPEG_CORE_VERSION}/dist/esm/${file}`,
    mirror: `https://unpkg.com/@ffmpeg/core@${FFMPEG_CORE_VERSION}/dist/esm/${file}`,
    bytes,
});

const HAND_BASE = 'https://tfhub.dev/mediapipe/tfjs-model/handpose_3d';
const handFile = (path: string, bytes: number): DownloadFile => ({
    url: `${HAND_BASE}/${path}?tfjs-format=file`,
    bytes,
});

/** The pages, their data and every script, from the list the build writes. */
async function appFiles(): Promise<DownloadFile[]> {
    const response = await fetch('/offline-manifest.json');
    if (!response.ok) throw new Error('The list of app files is missing');
    const list = (await response.json()) as [url: string, bytes: number][];
    return list.map(([url, bytes]) => ({ url, bytes }));
}

/** RNNoise is bundled as a chunk of its own; the build writes its name. Development builds have no list. */
async function noiseFiles(): Promise<DownloadFile[]> {
    const response = await fetch('/offline-engines.json');
    if (response.status === 404) return [];
    if (!response.ok) throw new Error('The list of engine files is missing');
    const { rnnoise } = (await response.json()) as { rnnoise: [url: string, bytes: number][] };
    return rnnoise.map(([url, bytes]) => ({ url, bytes }));
}

export const DOWNLOADS: DownloadItem[] = [
    segment('light'),
    segment('quality'),
    depth('compact'),
    depth('gpu'),
    background('standard', 'Standard cutout model', 'Removes the background of most photos'),
    background('detailed', 'High detail cutout model', 'Finer hair and edges'),
    upscale('photo'),
    upscale('anime'),
    upscale('faithful'),
    erase('best'),
    erase('quick'),
    {
        id: HARMONIZE_MODEL.downloadId,
        name: `${HARMONIZE_MODEL.label} model`,
        purpose: HARMONIZE_MODEL.hint,
        group: 'Pictures',
        files: () => [{ url: HARMONIZE_MODEL.url, bytes: HARMONIZE_MODEL.bytes }, ...ORT_RUNTIME],
    },
    extendBest,
    sketchToImage,
    ...FIX_ORDER.map(photoFix),
    ...COLOR_CHOICES.map(colorize),
    {
        id: 'face',
        name: 'Face finder',
        purpose: 'Finds the faces to blur',
        group: 'Pictures',
        files: () => [{ url: YUNET_URL, bytes: 232_589 }, ...ORT_RUNTIME],
    },
    {
        id: FACE_MESH_DOWNLOAD,
        name: 'Face points (MediaPipe)',
        purpose: 'Finds the eyes, brows and lips of each face',
        group: 'Pictures',
        files: () => [
            { url: FACE_MESH_MODEL_URL, bytes: FACE_MESH_MODEL_BYTES },
            ...vendor(FACE_MESH_WASM_DIR.replace('/vendor/', ''), FACE_MESH_WASM_FILES),
        ],
    },
    {
        id: OPEN_EYES_DOWNLOAD,
        name: 'Eye opening model (LivePortrait)',
        purpose: 'Opens closed eyes from one photo, with no second shot',
        group: 'Pictures',
        files: () => [...Object.values(OPEN_EYES_MODELS), ...MUSIC_RUNTIME],
    },
    {
        id: 'mozjpeg',
        name: 'JPEG encoder (MozJPEG)',
        purpose: 'Smaller JPEG files than your browser makes',
        group: 'Pictures',
        files: () =>
            vendor('mozjpeg', [
                ['worker.js', 536],
                ['encode.js', 1_623],
                ['meta.js', 683],
                ['utils.js', 1_272],
                ['codec/enc/mozjpeg_enc.js', 38_422],
                ['codec/enc/mozjpeg_enc.wasm', 251_524],
            ]),
    },
    {
        id: 'avif',
        name: 'AVIF codec (libavif)',
        purpose: 'Writes AVIF files, and opens them where your browser cannot',
        group: 'Pictures',
        files: () =>
            vendor('avif', [
                ['worker.js', 1_682],
                ['meta.js', 410],
                ['avif_enc.js', 39_621],
                ['avif_enc.wasm', 3_485_872],
                ['avif_dec.js', 35_029],
                ['avif_dec.wasm', 1_170_930],
            ]),
    },
    {
        id: 'jxl',
        name: 'JPEG XL codec (libjxl)',
        purpose: 'Writes JPEG XL files, and opens them where your browser cannot',
        group: 'Pictures',
        files: () =>
            vendor('jxl', [
                ['worker.js', 1_682],
                ['meta.js', 332],
                ['jxl_enc.js', 47_073],
                ['jxl_enc.wasm', 1_363_824],
                ['jxl_dec.js', 36_091],
                ['jxl_dec.wasm', 849_240],
            ]),
    },
    ...OCR_LANGUAGES.map(ocr),
    mrzOcr,
    {
        id: 'gifski',
        name: 'Best colours GIF encoder (gifski)',
        purpose: 'Makes GIFs with more colours per frame',
        group: 'Video and audio',
        files: () =>
            vendor('gifski', [
                ['worker.js', 639],
                ['gifski_wasm.js', 5_887],
                ['gifski_wasm_bg.wasm', 292_735],
            ]),
    },
    {
        id: 'ffmpeg',
        name: 'Video engine (FFmpeg)',
        purpose: 'Converts, compresses and cuts video and audio',
        group: 'Video and audio',
        files: () => [
            ffmpegCore('ffmpeg-core.js', 111_804),
            ffmpegCore('ffmpeg-core.wasm', 32_232_419),
            ...vendor('ffmpeg', [
                ['worker.js', 5_085],
                ['const.js', 1_016],
                ['errors.js', 332],
            ]),
        ],
    },
    {
        id: 'rnnoise',
        name: 'Noise reduction (RNNoise)',
        purpose: 'Takes hiss and room noise out of speech',
        group: 'Video and audio',
        onRequest: true,
        files: noiseFiles,
    },
    whisper('fast', 'Fast speech model', 'Whisper base: recordings to text'),
    whisper('accurate', 'Accurate speech model', 'Whisper small: better with Indonesian and noisy audio'),
    slowMotion('fast'),
    slowMotion('detailed'),
    ...MUSIC_MODELS.map((model) => musicRemover(model)),
    ...STEM_MODEL_LIST.map((model) => musicRemover(model, 'stem splitting')),
    kokoro('small'),
    kokoro('full'),
    voxcpm(),
    ...NAME_DOWNLOADS,
    ...TRANSLATION_MODELS.map((model): DownloadItem => ({
        id: model.downloadId,
        name: model.label,
        purpose: 'Translates on your device',
        group: 'Documents and data',
        files: () => [...huggingFace(model.repo, model.revision, model.files), ...TRANSFORMERS_RUNTIME],
    })),
    ...EMBEDDERS.map((model): DownloadItem => ({
        id: model.downloadId,
        name: `PDF search, ${model.label}`,
        purpose: 'Finds the passages that answer a question',
        group: 'Documents and data',
        files: () => [...huggingFace(model.repo, model.revision, model.files), ...TRANSFORMERS_RUNTIME],
    })),
    ...MEETING_DOWNLOADS,
    ...TOKENIZERS.flatMap((tokenizer): DownloadItem[] =>
        tokenizer.kind === 'hub'
            ? [
                  {
                      id: tokenizerDownloadId(tokenizer.id),
                      name: `${tokenizer.name} tokenizer`,
                      purpose: 'Counts tokens in text',
                      group: 'Documents and data',
                      files: () => huggingFace(tokenizer.repo, tokenizer.revision, tokenizer.files),
                  },
              ]
            : [],
    ),
    {
        id: 'hand',
        name: 'Hand tracking model',
        purpose: 'Turns PDF pages with a swipe in the air',
        group: 'Documents and data',
        files: () => [
            handFile('detector/lite/1/model.json', 108_902),
            handFile('detector/lite/1/group1-shard1of1.bin', 1_919_420),
            handFile('landmark/lite/1/model.json', 81_452),
            handFile('landmark/lite/1/group1-shard1of1.bin', 2_023_432),
        ],
    },
    {
        id: 'mupdf',
        name: 'Redaction engine (MuPDF)',
        purpose: 'Opens PDFs and removes what you redact',
        group: 'Documents and data',
        files: () =>
            vendor('mupdf', [
                ['worker.mjs', 611],
                ['redact-core.mjs', 13_997],
                ['mupdf.js', 103_250],
                ['mupdf-wasm.js', 28_861],
                ['mupdf-wasm.wasm', 10_416_688],
            ]),
    },
    {
        id: DOWNLOAD_ID,
        name: 'LibreOffice',
        purpose: 'Converts Office files to PDF with their layout',
        group: 'Documents and data',
        files: () => [
            { url: `${ENGINE_BASE}/soffice.wasm.gz`, bytes: 48_763_638 },
            { url: `${ENGINE_BASE}/soffice.data.gz`, bytes: 28_604_373 },
            ...vendor('libreoffice', [
                ['browser.worker.global.js', 109_156],
                ['soffice.js', 444_077],
                ['soffice.worker.js', 3_221],
            ]),
        ],
    },
    {
        id: 'duckdb',
        name: 'Table engine (DuckDB)',
        purpose: 'Opens CSV, Excel and Parquet files',
        group: 'Documents and data',
        files: () =>
            // The version folder matches DUCKDB_ENGINE in scripts/vendor-workers.mjs.
            vendor('duckdb', [
                ['duckdb-eh.wasm.gz', 7_677_553],
                ['duckdb-browser-eh.worker.js', 772_759],
                ['ext/v1.4.3/wasm_eh/parquet.duckdb_extension.wasm', 3_045_039],
                ['ext/v1.4.3/wasm_eh/json.duckdb_extension.wasm', 820_646],
                ['ext/v1.4.3/wasm_eh/excel.duckdb_extension.wasm', 601_479],
            ]),
    },
    {
        id: 'vtracer',
        name: 'Tracing engine (VTracer)',
        purpose: 'Turns pictures into SVG',
        group: 'Pictures',
        files: () =>
            vendor('vtracer', [
                ['worker.js', 810],
                ['vtracer_wasm.js', 15_147],
                ['vtracer_wasm_bg.wasm', 704_882],
            ]),
    },
    {
        id: 'font',
        name: 'Font engine (HarfBuzz, WOFF2)',
        purpose: 'Subsets and converts fonts',
        group: 'Documents and data',
        files: () =>
            vendor('font', [
                ['worker.js', 1_169],
                ['font-core.js', 2_243],
                ['harfbuzz-subset.wasm', 683_531],
                ['woff2.js', 948_640],
            ]),
    },
    {
        id: 'sqlite',
        name: 'SQLite engine (sql.js)',
        purpose: 'Opens SQLite databases',
        group: 'Documents and data',
        files: () =>
            vendor('sqlite', [
                ['worker.js', 687],
                ['sqlite-core.js', 2_388],
                ['sql-wasm.js', 46_535],
                ['sql-wasm.wasm', 658_410],
            ]),
    },
    {
        id: 'libarchive',
        name: 'Archive reader (libarchive)',
        purpose: 'Opens RAR, 7z, TAR and ZIP archives',
        group: 'Documents and data',
        files: () =>
            vendor('libarchive', [
                ['worker.js', 1_669],
                ['archive-core.js', 5_663],
                ['libarchive.js', 78_778],
                ['libarchive.wasm', 561_557],
                ['jszip.min.js', 97_781],
            ]),
    },
    ...MATH_MODEL_IDS.map(mathModel),
    {
        id: 'python-runner',
        name: 'Python',
        purpose: 'Runs Python code and notebook cells',
        group: 'Documents and data',
        files: () => [...RUNNER_FILES, { url: enginePath('/scripts/python-runner/worker.js'), bytes: 5_264 }],
    },
    {
        id: 'python-pdf',
        name: 'PDF to Word engine',
        purpose: 'Rebuilds a PDF as an editable document',
        group: 'Documents and data',
        files: () => engineFiles([PDF_TO_WORD_PACKAGES], PDF_SCRIPTS),
    },
    {
        id: 'python-documents',
        name: 'Document engine, light',
        purpose: 'Converts documents to Markdown with small readers',
        group: 'Documents and data',
        files: () => engineFiles([DOCUMENT_PACKAGES], DOCUMENT_SCRIPTS),
    },
    {
        id: 'python-markitdown',
        name: 'Document engine, full (MarkItDown)',
        purpose: 'More formats and cleaner Markdown',
        group: 'Documents and data',
        files: () => engineFiles([DOCUMENT_PACKAGES, MARKITDOWN_PACKAGES], DOCUMENT_SCRIPTS),
    },
    {
        id: 'app',
        name: 'All tool pages',
        purpose: 'Opens every tool with no connection',
        group: 'The app',
        onRequest: true,
        files: appFiles,
    },
];

export const ocrDownloadId = (languages: string) => `ocr-${languages}`;
