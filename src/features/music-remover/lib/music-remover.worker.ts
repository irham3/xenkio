/// <reference lib="webworker" />
import * as ort from 'onnxruntime-web';
import { ENGINE_CACHE_NAME, MODEL_SPECS } from '../constants';
import type { BackendMode, MusicRemoverModelId, WorkerRequest, WorkerResponse } from '../types';
import {
    bitRev512,
    fft512InPlace,
    fft7680,
    MDX_CHUNK_SAMPLES,
    MDX_DIM_F,
    MDX_DIM_T,
    MDX_HOP,
    MDX_N_FFT,
    MDX_PAD_LEN,
    N_FFT_512,
} from './dsp';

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

async function fetchModelBytes(modelKey: MusicRemoverModelId, origin: string): Promise<Uint8Array> {
    const spec = MODEL_SPECS[modelKey];
    if (spec.localPath) {
        const url = new URL(spec.localPath, origin).href;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Failed to load local model (${res.status}).`);
        return new Uint8Array(await res.arrayBuffer());
    }

    const cacheKey = spec.cacheKey ?? spec.url!;
    const cache = await caches.open(ENGINE_CACHE_NAME);
    const cached = await cache.match(cacheKey);
    if (cached) {
        post({ type: 'STATUS', text: 'Loading model from browser cache...' });
        return new Uint8Array(await cached.arrayBuffer());
    }

    const fetchUrl = spec.url!;
    post({ type: 'STATUS', text: `Downloading ${spec.label} (${spec.sizeLabel}, one-time)... 0%` });
    const resp = await fetch(fetchUrl);
    if (!resp.ok || !resp.body) {
        throw new Error(`Failed to download model (${resp.status}).`);
    }

    const total = Number(resp.headers.get('content-length')) || spec.approxBytes;
    const reader = resp.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    let lastPct = -1;

    while (true) {
        if (cancelRequested) throw new Error('Cancelled by user.');
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        const pct = Math.min(99, Math.round((received / total) * 100));
        if (pct !== lastPct) {
            lastPct = pct;
            post({
                type: 'STATUS',
                text: `Downloading model (${spec.sizeLabel}, cached in browser)... ${pct}%`,
            });
        }
    }

    const buf = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
        buf.set(chunk, offset);
        offset += chunk.length;
    }

    try {
        await cache.put(
            cacheKey,
            new Response(buf.buffer, {
                headers: { 'Content-Type': 'application/octet-stream' },
            }),
        );
    } catch {
        // Ignore cache quota failures in private browsing.
    }

    return buf;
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

async function getSession(
    modelKey: MusicRemoverModelId,
    backendMode: BackendMode,
    origin: string,
): Promise<CachedSession> {
    const cacheId = `${modelKey}:${backendMode}`;
    if (sessions[cacheId]) return sessions[cacheId];

    const version = ort.env.versions.web ?? '1.22.0-dev.20250409-89f8206ba4';
    ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${version}/dist/`;
    ort.env.wasm.numThreads = 1;

    const bytes = await fetchModelBytes(modelKey, origin);
    const providers: ('webgpu' | 'wasm')[] = backendMode === 'webgpu' ? ['webgpu', 'wasm'] : ['wasm'];

    for (const ep of providers) {
        try {
            post({ type: 'STATUS', text: `Initializing runtime (${ep.toUpperCase()})...` });
            const sess = await ort.InferenceSession.create(bytes, {
                executionProviders: [ep],
            });
            sessions[cacheId] = { sess, provider: ep };
            return sessions[cacheId];
        } catch {
            // Try next execution provider.
        }
    }

    throw new Error(`Failed to initialize ONNX Runtime for ${modelKey}.`);
}

async function runGtcrnOffline(
    mono16k: Float32Array,
    backendMode: BackendMode,
    origin: string,
): Promise<{ channels: Float32Array[]; sampleRate: number; provider: string }> {
    const { sess, provider } = await getSession('gtcrn', backendMode, origin);
    const totalLen = mono16k.length;
    const hop = 256;

    const sqrtHann = new Float32Array(N_FFT_512);
    for (let i = 0; i < N_FFT_512; i++) {
        sqrtHann[i] = Math.sqrt(0.5 * (1.0 - Math.cos((2.0 * Math.PI * i) / N_FFT_512)));
    }

    const paddedLen = totalLen + N_FFT_512;
    const padded = new Float32Array(paddedLen);
    padded.set(mono16k, hop);

    const outBuf = new Float32Array(paddedLen);
    const fftRe = new Float32Array(N_FFT_512);
    const fftIm = new Float32Array(N_FFT_512);
    const specRe = new Float32Array(N_FFT_512);
    const specIm = new Float32Array(N_FFT_512);

    let convCache = new ort.Tensor('float32', new Float32Array(2 * 1 * 16 * 16 * 33), [2, 1, 16, 16, 33]);
    let traCache = new ort.Tensor('float32', new Float32Array(2 * 3 * 1 * 1 * 16), [2, 3, 1, 1, 16]);
    let interCache = new ort.Tensor('float32', new Float32Array(2 * 1 * 33 * 16), [2, 1, 33, 16]);

    const totalFrames = Math.ceil(totalLen / hop) + 1;
    let lastProgress = -1;

    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
        if (cancelRequested) throw new Error('Cancelled by user.');
        const start = frameIdx * hop;

        for (let i = 0; i < N_FFT_512; i++) {
            const r = bitRev512[i];
            const s = start + r < paddedLen ? padded[start + r] : 0;
            fftRe[i] = s * sqrtHann[r];
            fftIm[i] = 0;
        }
        fft512InPlace(fftRe, fftIm, false);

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

        for (let k = 1; k < N_FFT_512 / 2; k++) {
            specRe[N_FFT_512 - k] = specRe[k];
            specIm[N_FFT_512 - k] = -specIm[k];
        }
        for (let i = 0; i < N_FFT_512; i++) {
            const r = bitRev512[i];
            fftRe[i] = specRe[r];
            fftIm[i] = specIm[r];
        }
        fft512InPlace(fftRe, fftIm, true);

        for (let i = 0; i < N_FFT_512 && start + i < paddedLen; i++) {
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

const mdxHann = new Float32Array(MDX_N_FFT);
for (let i = 0; i < MDX_N_FFT; i++) {
    mdxHann[i] = 0.5 * (1.0 - Math.cos((2.0 * Math.PI * i) / MDX_N_FFT));
}

function mdxBuildInputTensor(
    chunkL: Float32Array,
    chunkR: Float32Array,
): { tensorData: Float32Array; planeSize: number } {
    const paddedL = new Float32Array(MDX_CHUNK_SAMPLES + MDX_N_FFT);
    const paddedR = new Float32Array(MDX_CHUNK_SAMPLES + MDX_N_FFT);
    paddedL.set(chunkL, MDX_PAD_LEN);
    paddedR.set(chunkR, MDX_PAD_LEN);

    const winFrame = new Float32Array(MDX_N_FFT);
    const outRe = new Float32Array(MDX_N_FFT);
    const outIm = new Float32Array(MDX_N_FFT);

    const planeSize = MDX_DIM_F * MDX_DIM_T;
    const tensorData = new Float32Array(4 * planeSize);

    for (let f = 0; f < MDX_DIM_T; f++) {
        const start = f * MDX_HOP;
        for (let i = 0; i < MDX_N_FFT; i++) winFrame[i] = paddedL[start + i] * mdxHann[i];
        fft7680(winFrame, null, outRe, outIm, false);
        for (let k = 0; k < MDX_DIM_F; k++) {
            const idx = k * MDX_DIM_T + f;
            tensorData[idx] = outRe[k];
            tensorData[planeSize + idx] = outIm[k];
        }
    }

    for (let f = 0; f < MDX_DIM_T; f++) {
        const start = f * MDX_HOP;
        for (let i = 0; i < MDX_N_FFT; i++) winFrame[i] = paddedR[start + i] * mdxHann[i];
        fft7680(winFrame, null, outRe, outIm, false);
        for (let k = 0; k < MDX_DIM_F; k++) {
            const idx = k * MDX_DIM_T + f;
            tensorData[2 * planeSize + idx] = outRe[k];
            tensorData[3 * planeSize + idx] = outIm[k];
        }
    }

    return { tensorData, planeSize };
}

async function runMdxOffline(
    left: Float32Array,
    right: Float32Array,
    modelKey: MusicRemoverModelId,
    backendMode: BackendMode,
    origin: string,
): Promise<{ channels: Float32Array[]; sampleRate: number; provider: string }> {
    const { sess, provider } = await getSession(modelKey, backendMode, origin);
    const compensate = MODEL_SPECS[modelKey].compensate;
    const totalLen = left.length;

    const step = Math.floor(MDX_CHUNK_SAMPLES / 2);
    const numChunks = Math.max(1, Math.ceil((totalLen - MDX_CHUNK_SAMPLES) / step) + 1);

    const outL = new Float32Array(totalLen);
    const outR = new Float32Array(totalLen);
    const weightSum = new Float32Array(totalLen);

    const chunkWin = new Float32Array(MDX_CHUNK_SAMPLES);
    for (let i = 0; i < MDX_CHUNK_SAMPLES; i++) {
        const t = Math.sin((Math.PI * (i + 0.5)) / MDX_CHUNK_SAMPLES);
        chunkWin[i] = t * t;
    }

    const specInRe = new Float32Array(MDX_N_FFT);
    const specInIm = new Float32Array(MDX_N_FFT);
    const timeRe = new Float32Array(MDX_N_FFT);
    const olaL = new Float32Array(MDX_CHUNK_SAMPLES + MDX_N_FFT);
    const olaR = new Float32Array(MDX_CHUNK_SAMPLES + MDX_N_FFT);
    const winSum = new Float32Array(MDX_CHUNK_SAMPLES + MDX_N_FFT);

    const inputName = sess.inputNames[0];
    const outputName = sess.outputNames[0];

    for (let c = 0; c < numChunks; c++) {
        if (cancelRequested) throw new Error('Cancelled by user.');
        const chunkStart = c * step;
        const chunkL = new Float32Array(MDX_CHUNK_SAMPLES);
        const chunkR = new Float32Array(MDX_CHUNK_SAMPLES);
        const copyLen = Math.min(MDX_CHUNK_SAMPLES, Math.max(0, totalLen - chunkStart));
        if (copyLen > 0) {
            chunkL.set(left.subarray(chunkStart, chunkStart + copyLen));
            chunkR.set(right.subarray(chunkStart, chunkStart + copyLen));
        }

        post({
            type: 'PROGRESS',
            percent: Math.round((c / numChunks) * 100),
            stepDone: c,
            stepTotal: numChunks,
            text: `Processing segment ${c + 1}/${numChunks} (${provider.toUpperCase()})...`,
        });

        const { tensorData, planeSize } = mdxBuildInputTensor(chunkL, chunkR);
        const inputTensor = new ort.Tensor('float32', tensorData, [1, 4, MDX_DIM_F, MDX_DIM_T]);
        const results = await sess.run({ [inputName]: inputTensor });
        const outTensor = results[outputName];
        const outData = outTensor.data as Float32Array;

        olaL.fill(0);
        olaR.fill(0);
        winSum.fill(0);

        for (let f = 0; f < MDX_DIM_T; f++) {
            const start = f * MDX_HOP;

            specInRe.fill(0);
            specInIm.fill(0);
            for (let k = 0; k < MDX_DIM_F; k++) {
                const idx = k * MDX_DIM_T + f;
                const re = outData[idx];
                const im = outData[planeSize + idx];
                specInRe[k] = re;
                specInIm[k] = im;
                if (k > 0) {
                    specInRe[MDX_N_FFT - k] = re;
                    specInIm[MDX_N_FFT - k] = -im;
                }
            }
            fft7680(specInRe, specInIm, timeRe, null, true);
            for (let i = 0; i < MDX_N_FFT; i++) {
                const w = mdxHann[i];
                olaL[start + i] += timeRe[i] * w;
                winSum[start + i] += w * w;
            }

            specInRe.fill(0);
            specInIm.fill(0);
            for (let k = 0; k < MDX_DIM_F; k++) {
                const idx = k * MDX_DIM_T + f;
                const re = outData[2 * planeSize + idx];
                const im = outData[3 * planeSize + idx];
                specInRe[k] = re;
                specInIm[k] = im;
                if (k > 0) {
                    specInRe[MDX_N_FFT - k] = re;
                    specInIm[MDX_N_FFT - k] = -im;
                }
            }
            fft7680(specInRe, specInIm, timeRe, null, true);
            for (let i = 0; i < MDX_N_FFT; i++) {
                olaR[start + i] += timeRe[i] * mdxHann[i];
            }
        }

        disposeTensor(inputTensor);
        disposeTensor(outTensor);

        for (let i = 0; i < copyLen; i++) {
            const stftPos = MDX_PAD_LEN + i;
            const denom = winSum[stftPos] > 1e-8 ? winSum[stftPos] : 1.0;
            const vL = (olaL[stftPos] / denom) * compensate;
            const vR = (olaR[stftPos] / denom) * compensate;

            let w = chunkWin[i];
            if (c === 0 && i < step) w = 1.0;
            if (c === numChunks - 1 && i >= step) w = 1.0;

            outL[chunkStart + i] += vL * w;
            outR[chunkStart + i] += vR * w;
            weightSum[chunkStart + i] += w;
        }

        post({
            type: 'PROGRESS',
            percent: Math.round(((c + 1) / numChunks) * 100),
            stepDone: c + 1,
            stepTotal: numChunks,
            text: `Segment ${c + 1}/${numChunks} complete (${provider.toUpperCase()})`,
        });
    }

    for (let i = 0; i < totalLen; i++) {
        const w = weightSum[i] > 1e-6 ? weightSum[i] : 1.0;
        outL[i] /= w;
        outR[i] /= w;
    }

    return { channels: [outL, outR], sampleRate: 44100, provider };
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
            const { modelKey, backendMode, channels, origin } = msg;
            const res =
                modelKey === 'gtcrn'
                    ? await runGtcrnOffline(channels[0], backendMode, origin)
                    : await runMdxOffline(channels[0], channels[1] ?? channels[0], modelKey, backendMode, origin);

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
