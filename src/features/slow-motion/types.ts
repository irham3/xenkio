export type ModelId = 'fast' | 'detailed';

export type SpeedId = 'x2' | 'x4' | 'smooth';

/** Slows the clip by `factor`, or keeps its length and raises it to `fps` frames a second. */
export type SpeedPlan = { kind: 'slow'; factor: number } | { kind: 'smooth'; fps: number };

/** What the clip is run on. The processor is the fallback where WebGPU is missing. */
export type Backend = 'gpu' | 'cpu';

export interface VideoInfo {
    /** Display size, after any rotation stored in the file. */
    width: number;
    height: number;
    duration: number;
    /** Average frames a second. */
    fps: number;
    hasAudio: boolean;
}

/** One frame of the result: the source frame itself (`t` is 0) or a made-up one `t` of the way to the next. */
export interface OutputFrame {
    t: number;
    /** Seconds from the start of the result. */
    time: number;
    duration: number;
}

export type WorkerRequest =
    | { type: 'init'; model: ModelId; backend: Backend }
    | {
          type: 'pair';
          id: number;
          width: number;
          height: number;
          /** RGBA bytes of the two source frames. */
          a: ArrayBuffer;
          b: ArrayBuffer;
          /** How far from `a` to `b` each new frame lies, between 0 and 1. */
          times: number[];
      };

export type WorkerResponse =
    | { type: 'download'; loaded: number; total: number }
    | { type: 'ready'; backend: Backend }
    | { type: 'pair'; id: number; frames: ArrayBuffer[]; cut: boolean }
    | { type: 'error'; message: string };
