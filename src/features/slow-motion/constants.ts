import type { Backend, ModelId, SpeedId, SpeedPlan } from './types';

export interface SlowMotionModel {
    label: string;
    hint: string;
    url: string;
    bytes: number;
    downloadId: string;
}

/**
 * Both are RIFE from Practical-RIFE (hzwer, MIT licence for code and weights), as ONNX files pinned to a commit
 * whose model card states the licence. Sizes are the bytes of the files.
 */
export const MODELS: Record<ModelId, SlowMotionModel> = {
    fast: {
        label: 'Fast',
        hint: 'RIFE 4.17 lite. A 10 MB download, lighter on weak devices',
        url: 'https://huggingface.co/archgod94/tellcue-models/resolve/33c3976e89d1a8297657fec9f37f570f763b1a27/rife-v4.17-lite.onnx',
        bytes: 10_587_467,
        downloadId: 'slow-motion-fast',
    },
    detailed: {
        label: 'Detailed',
        hint: 'RIFE 4.9. A 21 MB download, keeps more detail in hard motion',
        url: 'https://huggingface.co/edgetools/rife/resolve/321b593c5f36c26f5b08fa2838dcf5eece382fa0/rife49.onnx',
        bytes: 21_458_882,
        downloadId: 'slow-motion-detailed',
    },
};

export const SPEEDS: Record<SpeedId, { label: string; hint: string; plan: SpeedPlan }> = {
    x2: { label: '2× slower', hint: 'One new frame between every two', plan: { kind: 'slow', factor: 2 } },
    x4: { label: '4× slower', hint: 'Three new frames between every two', plan: { kind: 'slow', factor: 4 } },
    smooth: {
        label: 'Smooth to 60 fps',
        hint: 'Same speed and length, more frames, sound kept where it can be',
        plan: { kind: 'smooth', fps: 60 },
    },
};

/**
 * What a clip may take on each backend. A new frame costs one run of the model, so time grows with the
 * pixels and the frames. Measured in Chrome on one recent laptop at 1280 × 704: about 0.1 s a frame on
 * WebGPU and about 1.5 s on the processor. Other devices differ; the page measures its own speed while it works.
 */
export const LIMITS: Record<Backend, { longSide: number; maxFrames: number; reason: string }> = {
    gpu: {
        longSide: 1280,
        maxFrames: 600,
        reason: 'A new frame is one run of the model, so time and memory grow with size and length.',
    },
    cpu: {
        longSide: 640,
        maxFrames: 90,
        reason: 'Without WebGPU the processor does the work, about ten times slower.',
    },
};

/** A new frame this close to a source frame is replaced by the source frame, which needs no run of the model. */
export const SNAP = 0.04;
/** The share of pixels that must change, on average, before two frames count as a scene cut. */
export const CUT_THRESHOLD = 0.16;
/** The shortest range worth making. */
export const MIN_SECONDS = 0.5;
/** Smooth mode does nothing for a clip already this close to the target. */
export const SMOOTH_MARGIN = 0.92;
