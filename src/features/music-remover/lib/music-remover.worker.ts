/// <reference lib="webworker" />
// A newer runtime than the other tools use: the RoFormer graph does not load on theirs.
import * as ort from 'onnxruntime-web-next/webgpu';
import { MODEL_SPECS, STEM_MODELS, STEMS } from '../constants';
import type { BackendMode, ModelSpec, StemModelId, WorkerRequest, WorkerResponse } from '../types';
import { fft, istft, separateInChunks, stft, type Spectrogram } from './dsp';

interface CachedSession {
    sess: ort.InferenceSession;
    provider: string;
}

const sessions: Record<string, CachedSession> = {};
let cancelRequested = false;

const post = (message: WorkerResponse, transfer?: Transferable[]) => {
    if (transfer) self.postMessage(message, transfer);
    else self.postMessage(message);
};

/** A model file. The download catalogue saved it, so the service worker serves it from the browser. */
async function fetchFile(url: string): Promise<Uint8Array> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load the model (${response.status}).`);
    return new Uint8Array(await response.arrayBuffer());
}

function disposeTensor(t: ort.Tensor | undefined): void {
    if (t && typeof t.dispose === 'function') {
        try {
            t.dispose();
        } catch {
            // Ignore disposal errors.
        }
    }
}

/** A session for the model, or for one of the networks of a model that has several. */
async function getSession(spec: ModelSpec, backendMode: BackendMode, files = spec.files): Promise<CachedSession> {
    const cacheId = `${files[0].url}:${backendMode}`;
    if (sessions[cacheId]) return sessions[cacheId];

    // The runtime the download catalogue saved; the service worker keeps it for offline use.
    ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
    ort.env.wasm.numThreads = 1;

    post({ type: 'STATUS', text: `Loading ${spec.label}...` });
    const [model, ...external] = await Promise.all(files.map((file) => fetchFile(file.url)));
    const externalData = external.map((data, i) => ({ path: files[i + 1].url.split('/').pop() as string, data }));

    const providers: ('webgpu' | 'wasm')[] = spec.requiresWebGpu
        ? ['webgpu']
        : backendMode === 'webgpu'
          ? ['webgpu', 'wasm']
          : ['wasm'];

    let failure = '';
    for (const ep of providers) {
        try {
            post({ type: 'STATUS', text: `Initializing runtime (${ep.toUpperCase()})...` });
            const sess = await ort.InferenceSession.create(model, { executionProviders: [ep], externalData });
            sessions[cacheId] = { sess, provider: ep };
            return sessions[cacheId];
        } catch (err) {
            failure = err instanceof Error ? err.message : String(err);
        }
    }

    throw new Error(`Failed to initialize ONNX Runtime for ${spec.label}: ${failure}`);
}

async function runGtcrnOffline(
    mono16k: Float32Array,
    backendMode: BackendMode,
): Promise<{ channels: Float32Array[]; sampleRate: number; provider: string }> {
    const { sess, provider } = await getSession(MODEL_SPECS.gtcrn, backendMode);
    const totalLen = mono16k.length;
    const hop = 256;
    const nFft = 512;

    const sqrtHann = new Float32Array(nFft);
    for (let i = 0; i < nFft; i++) {
        sqrtHann[i] = Math.sqrt(0.5 * (1.0 - Math.cos((2.0 * Math.PI * i) / nFft)));
    }

    const paddedLen = totalLen + nFft;
    const padded = new Float32Array(paddedLen);
    padded.set(mono16k, hop);

    const outBuf = new Float32Array(paddedLen);
    const fftRe = new Float32Array(nFft);
    const fftIm = new Float32Array(nFft);
    const specRe = new Float32Array(nFft);
    const specIm = new Float32Array(nFft);

    let convCache = new ort.Tensor('float32', new Float32Array(2 * 1 * 16 * 16 * 33), [2, 1, 16, 16, 33]);
    let traCache = new ort.Tensor('float32', new Float32Array(2 * 3 * 1 * 1 * 16), [2, 3, 1, 1, 16]);
    let interCache = new ort.Tensor('float32', new Float32Array(2 * 1 * 33 * 16), [2, 1, 33, 16]);

    const totalFrames = Math.ceil(totalLen / hop) + 1;
    let lastProgress = -1;

    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
        if (cancelRequested) throw new Error('Cancelled by user.');
        const start = frameIdx * hop;

        for (let i = 0; i < nFft; i++) {
            const s = start + i < paddedLen ? padded[start + i] : 0;
            fftRe[i] = s * sqrtHann[i];
            fftIm[i] = 0;
        }
        fft(fftRe, fftIm, false);

        const mixData = new Float32Array(257 * 2);
        for (let k = 0; k < 257; k++) {
            mixData[2 * k] = fftRe[k];
            mixData[2 * k + 1] = fftIm[k];
        }

        const mixTensor = new ort.Tensor('float32', mixData, [1, 257, 1, 2]);
        const prevConv = convCache;
        const prevTra = traCache;
        const prevInter = interCache;

        const res = await sess.run({
            mix: mixTensor,
            conv_cache: prevConv,
            tra_cache: prevTra,
            inter_cache: prevInter,
        });

        convCache = res.conv_cache_out;
        traCache = res.tra_cache_out;
        interCache = res.inter_cache_out;

        const enh = res.enh.data as Float32Array;
        for (let k = 0; k < 257; k++) {
            specRe[k] = enh[2 * k];
            specIm[k] = enh[2 * k + 1];
        }

        disposeTensor(mixTensor);
        disposeTensor(prevConv);
        disposeTensor(prevTra);
        disposeTensor(prevInter);
        disposeTensor(res.enh);

        for (let k = 1; k < nFft / 2; k++) {
            specRe[nFft - k] = specRe[k];
            specIm[nFft - k] = -specIm[k];
        }
        fftRe.set(specRe);
        fftIm.set(specIm);
        fft(fftRe, fftIm, true);

        for (let i = 0; i < nFft && start + i < paddedLen; i++) {
            outBuf[start + i] += fftRe[i] * sqrtHann[i];
        }

        const pct = Math.round(((frameIdx + 1) / totalFrames) * 100);
        if (pct !== lastProgress) {
            lastProgress = pct;
            post({
                type: 'PROGRESS',
                percent: pct,
                stepDone: frameIdx + 1,
                stepTotal: totalFrames,
                text: `Removing music with GTCRN (${provider.toUpperCase()})... ${pct}%`,
            });
        }
    }

    const result = outBuf.slice(hop, hop + totalLen);
    return { channels: [result], sampleRate: 16000, provider };
}

// RoFormer: one fixed window of 1100 STFT frames, stereo bins interleaved, complex mask out.
const ROFORMER_N_FFT = 2048;
const ROFORMER_HOP = 441;
const ROFORMER_FRAMES = 1100;
const ROFORMER_CHUNK = ROFORMER_HOP * (ROFORMER_FRAMES - 1);

async function runRoformerChunk(sess: ort.InferenceSession, chunk: Float32Array[]): Promise<Float32Array[]> {
    const specs = chunk.map((channel) => stft(channel, ROFORMER_N_FFT, ROFORMER_HOP));
    const { bins, frames } = specs[0];
    const rows = bins * 2;
    const input = new Float32Array(rows * frames * 2);
    for (const [c, spec] of specs.entries()) {
        for (let k = 0; k < bins; k++) {
            for (let t = 0; t < frames; t++) {
                const at = ((k * 2 + c) * frames + t) * 2;
                input[at] = spec.re[t * bins + k];
                input[at + 1] = spec.im[t * bins + k];
            }
        }
    }

    const tensor = new ort.Tensor('float32', input, [1, rows, frames, 2]);
    const { masks } = await sess.run({ stft_repr: tensor });
    const mask = masks.data as Float32Array;

    const separated = specs.map((spec, c) => {
        for (let k = 0; k < bins; k++) {
            for (let t = 0; t < frames; t++) {
                const at = ((k * 2 + c) * frames + t) * 2;
                const i = t * bins + k;
                const re = spec.re[i];
                const im = spec.im[i];
                // The DC bin carries no voice.
                spec.re[i] = k === 0 ? 0 : re * mask[at] - im * mask[at + 1];
                spec.im[i] = k === 0 ? 0 : re * mask[at + 1] + im * mask[at];
            }
        }
        return istft(spec, ROFORMER_N_FFT, ROFORMER_HOP, ROFORMER_CHUNK);
    });

    disposeTensor(tensor);
    disposeTensor(masks);
    return separated;
}

// Open-Unmix: takes the mix magnitude and answers with the vocal magnitude.
const UMX_N_FFT = 4096;
const UMX_HOP = 1024;
const UMX_CHUNK = UMX_HOP * 431;

/** The chunk's spectrograms and their magnitudes, as Open-Unmix takes them. */
function umxInput(chunk: Float32Array[]) {
    const specs = chunk.map((channel) => stft(channel, UMX_N_FFT, UMX_HOP));
    const { bins, frames } = specs[0];
    const magnitude = new Float32Array(2 * bins * frames);
    for (const [c, spec] of specs.entries()) {
        for (let k = 0; k < bins; k++) {
            for (let t = 0; t < frames; t++) {
                const i = t * bins + k;
                magnitude[(c * bins + k) * frames + t] = Math.hypot(spec.re[i], spec.im[i]);
            }
        }
    }
    const tensor = new ort.Tensor('float32', magnitude, [1, 2, bins, frames]);
    return { specs, magnitude, tensor };
}

/** The magnitude one Open-Unmix network estimates for its source. */
async function umxEstimate(sess: ort.InferenceSession, tensor: ort.Tensor): Promise<Float32Array> {
    const results = await sess.run({ [sess.inputNames[0]]: tensor });
    const output = results[sess.outputNames[0]];
    const estimate = (output.data as Float32Array).slice();
    disposeTensor(output);
    return estimate;
}

/** The chunk with each time and frequency bin scaled by `gain(index into the magnitudes)`. */
function masked(specs: Spectrogram[], gain: (at: number) => number): Float32Array[] {
    return specs.map((spec, c) => {
        const { bins, frames } = spec;
        const re = new Float32Array(spec.re.length);
        const im = new Float32Array(spec.im.length);
        for (let k = 0; k < bins; k++) {
            for (let t = 0; t < frames; t++) {
                const i = t * bins + k;
                const scale = gain((c * bins + k) * frames + t);
                re[i] = spec.re[i] * scale;
                im[i] = spec.im[i] * scale;
            }
        }
        return istft({ bins, frames, re, im }, UMX_N_FFT, UMX_HOP, UMX_CHUNK);
    });
}

async function runUmxChunk(sess: ort.InferenceSession, chunk: Float32Array[]): Promise<Float32Array[]> {
    const { specs, magnitude, tensor } = umxInput(chunk);
    const vocals = await umxEstimate(sess, tensor);
    disposeTensor(tensor);
    return masked(specs, (at) => Math.min(1, Math.max(0, vocals[at] / Math.max(magnitude[at], 1e-8))));
}

/** Four stems: each network's share of the energy the four estimate, so the stems add up to the mix. */
async function runUmxStemsChunk(networks: ort.InferenceSession[], chunk: Float32Array[]): Promise<Float32Array[]> {
    const { specs, tensor } = umxInput(chunk);
    const estimates: Float32Array[] = [];
    for (const network of networks) estimates.push(await umxEstimate(network, tensor));
    disposeTensor(tensor);

    const total = new Float32Array(estimates[0].length);
    for (const estimate of estimates) {
        for (let i = 0; i < total.length; i++) total[i] += estimate[i] * estimate[i];
    }
    return estimates.flatMap((estimate) =>
        masked(specs, (at) => (estimate[at] * estimate[at]) / Math.max(total[at], 1e-10)),
    );
}

// HTDemucs: 7.8 seconds of waveform in, four stereo stems out.
const DEMUCS_CHUNK = 343_980;

async function runDemucsChunk(sess: ort.InferenceSession, chunk: Float32Array[]): Promise<Float32Array[]> {
    const input = new Float32Array(DEMUCS_CHUNK * 2);
    input.set(chunk[0]);
    input.set(chunk[1], DEMUCS_CHUNK);
    const tensor = new ort.Tensor('float32', input, [1, 2, DEMUCS_CHUNK]);
    const results = await sess.run({ [sess.inputNames[0]]: tensor });
    const output = results[sess.outputNames[0]];
    const data = output.data as Float32Array;
    const separated = Array.from({ length: STEMS.length * 2 }, (_, c) =>
        data.slice(c * DEMUCS_CHUNK, (c + 1) * DEMUCS_CHUNK),
    );
    disposeTensor(tensor);
    disposeTensor(output);
    return separated;
}

/** What runs one chunk of the track, its length and how far apart the chunks start. */
async function chunkRunner(modelKey: 'umx' | 'roformer' | StemModelId, backendMode: BackendMode) {
    if (modelKey === 'stems-umx') {
        const spec = STEM_MODELS[modelKey];
        const networks: CachedSession[] = [];
        for (const file of spec.files) networks.push(await getSession(spec, backendMode, [file]));
        const sessionsOfStems = networks.map((network) => network.sess);
        return {
            provider: networks[0].provider,
            length: UMX_CHUNK,
            step: UMX_CHUNK / 2,
            run: (chunk: Float32Array[]) => runUmxStemsChunk(sessionsOfStems, chunk),
        };
    }

    const spec = modelKey === 'stems-htdemucs' ? STEM_MODELS[modelKey] : MODEL_SPECS[modelKey];
    const { sess, provider } = await getSession(spec, backendMode);
    const [runChunk, length, step] =
        modelKey === 'stems-htdemucs'
            ? [runDemucsChunk, DEMUCS_CHUNK, DEMUCS_CHUNK * 0.75]
            : modelKey === 'roformer'
              ? [runRoformerChunk, ROFORMER_CHUNK, Math.floor(ROFORMER_CHUNK / 2)]
              : [runUmxChunk, UMX_CHUNK, UMX_CHUNK / 2];
    return { provider, length, step, run: (chunk: Float32Array[]) => runChunk(sess, chunk) };
}

async function runStereoOffline(
    left: Float32Array,
    right: Float32Array,
    modelKey: 'umx' | 'roformer' | StemModelId,
    backendMode: BackendMode,
): Promise<{ channels: Float32Array[]; sampleRate: number; provider: string }> {
    const { provider, length, step, run } = await chunkRunner(modelKey, backendMode);

    const progress = (done: number, count: number) =>
        post({
            type: 'PROGRESS',
            percent: Math.round((done / count) * 100),
            stepDone: done,
            stepTotal: count,
            text: `Processing segment ${Math.min(done + 1, count)}/${count} (${provider.toUpperCase()})...`,
        });

    const channels = await separateInChunks(
        [left, right],
        length,
        async (chunk, index, count) => {
            if (cancelRequested) throw new Error('Cancelled by user.');
            progress(index, count);
            const separated = await run(chunk);
            progress(index + 1, count);
            return separated;
        },
        step,
    );

    return { channels, sampleRate: 44100, provider };
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
    const msg = event.data;
    if (msg.type === 'CANCEL') {
        cancelRequested = true;
        return;
    }

    if (msg.type === 'PROCESS') {
        cancelRequested = false;
        try {
            const { modelKey, backendMode, channels } = msg;
            const res =
                modelKey === 'gtcrn'
                    ? await runGtcrnOffline(channels[0], backendMode)
                    : await runStereoOffline(channels[0], channels[1] ?? channels[0], modelKey, backendMode);

            const transfers = res.channels.map((ch) => ch.buffer);
            post(
                {
                    type: 'DONE',
                    channels: res.channels,
                    sampleRate: res.sampleRate,
                    provider: res.provider,
                },
                transfers,
            );
        } catch (err) {
            post({
                type: 'ERROR',
                error: err instanceof Error ? err.message : String(err),
            });
        }
    }
};
