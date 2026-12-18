/** The id of the eye-opening models in the download catalogue. */
export const OPEN_EYES_DOWNLOAD = 'open-eyes';

// LivePortrait (KlingAIResearch/LivePortrait, MIT, code and weights), from the FasterLivePortrait ONNX
// exports (warmshao/FasterLivePortrait, MIT). The warper's 5D GridSample is rewritten as 4D for WebGPU
// and its weights made 16-bit by scripts/open-eyes-models. Pinned to the commit that holds these files.
const BASE = 'https://huggingface.co/irhamtri/liveportrait-onnx/resolve/4f87a3fe97fb373993ba769cacefd7ec37e29b5a';

const file = (name: string, bytes: number) => ({ url: `${BASE}/${name}`, bytes });

export const OPEN_EYES_MODELS = {
    appearance: file('appearance-feature-extractor.onnx', 3_355_896),
    motion: file('motion-extractor-fp16.onnx', 56_475_764),
    stitching: file('stitching.onnx', 182_363),
    stitchingEye: file('stitching-eye.onnx', 580_926),
    warper: file('warping-spade-4d-mixed.onnx', 219_513_806),
};

export type OpenEyesModel = keyof typeof OPEN_EYES_MODELS;

/** How open the eyes are made, on LivePortrait's eye ratio scale. */
export const OPENNESS = {
    relaxed: 0.28,
    natural: 0.35,
    wide: 0.42,
} as const;

export type Openness = keyof typeof OPENNESS;

export const OPENNESS_LABELS: Record<Openness, string> = {
    relaxed: 'Relaxed',
    natural: 'Natural',
    wide: 'Wide',
};

/** LivePortrait reads the face from a 256 square and draws a 512 one. */
export const INPUT_SIDE = 256;
export const OUTPUT_SIDE = 512;
