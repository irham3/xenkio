// The newer runtime: it has the WebGPU GridSample, Resize and 3D convolution the warper needs.
import * as ort from 'onnxruntime-web-next/webgpu';
import { INPUT_SIDE, OPEN_EYES_MODELS, OUTPUT_SIDE, type OpenEyesModel } from './models';
import { posedKeypoints } from './keypoints';
import { usablePrediction } from './prediction';
import type { Device, WorkerRequest, WorkerResponse } from './types';

// Minimal WebGPU surface; the project does not ship @webgpu/types.
interface GpuNavigator {
    gpu?: { requestAdapter(): Promise<object | null> };
}

const post = (message: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

// The runtime files the download catalogue saved; the service worker keeps them for offline use.
ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
ort.env.logLevel = 'error';

let gpuPromise: Promise<boolean> | null = null;
function hasWebGpu(): Promise<boolean> {
    gpuPromise ??= (async () => {
        const nav: WorkerNavigator & GpuNavigator = navigator;
        try {
            return Boolean(await nav.gpu?.requestAdapter());
        } catch {
            return false;
        }
    })();
    return gpuPromise;
}

const sessions = new Map<string, Promise<ort.InferenceSession>>();

async function load(model: OpenEyesModel): Promise<Uint8Array> {
    const response = await fetch(OPEN_EYES_MODELS[model].url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
}

function session(model: OpenEyesModel, device: Device): Promise<ort.InferenceSession> {
    // The small keypoint models run on the processor: a GPU round trip costs more than they do.
    const where: Device = model === 'stitching' || model === 'stitchingEye' ? 'wasm' : device;
    const key = `${model}:${where}`;
    let created = sessions.get(key);
    if (!created) {
        created = load(model).then((file) =>
            ort.InferenceSession.create(file, {
                executionProviders: [where],
                // On the processor, 'all' turns the 16-bit weights into 32-bit copies and adds blocked
                // layouts: about 740 MB more at the peak, for a run only about 20% faster.
                graphOptimizationLevel: where === 'wasm' ? 'extended' : 'all',
                // Node placement notes are harmless but print as console errors.
                logSeverityLevel: 3,
            }),
        );
        sessions.set(key, created);
        created.catch(() => sessions.delete(key));
    }
    return created;
}

async function releaseWhere(matches: (key: string) => boolean) {
    for (const [key, created] of [...sessions]) {
        if (!matches(key)) continue;
        sessions.delete(key);
        await created.then((done) => done.release()).catch(() => undefined);
    }
}

const releaseDevice = (device: Device) => releaseWhere((key) => key.endsWith(`:${device}`));

async function run1(model: OpenEyesModel, device: Device, feeds: Record<string, ort.Tensor>) {
    const created = await session(model, device);
    return created.run(feeds);
}

const data = (tensor: ort.Tensor) => tensor.data as Float32Array;

/** What is read once per face: its look, and its keypoints as they are. */
interface Source {
    face: string;
    device: Device;
    feature: ort.Tensor;
    keypoints: Float32Array;
}

let source: Source | null = null;

async function readFace(request: WorkerRequest, device: Device): Promise<Source> {
    if (source?.face === request.face && source.device === device) return source;
    source = null;
    const img = new ort.Tensor('float32', request.input, [1, 3, INPUT_SIDE, INPUT_SIDE]);
    const appearance = await run1('appearance', device, { img });
    const motion = await run1('motion', device, { img });
    const pose = (name: string) => data(motion[name]);
    source = {
        face: request.face,
        device,
        feature: appearance.output,
        keypoints: posedKeypoints({
            pitch: pose('pitch'),
            yaw: pose('yaw'),
            roll: pose('roll'),
            t: pose('t'),
            exp: pose('exp'),
            scale: pose('scale')[0],
            kp: pose('kp'),
        }),
    };
    // On the processor the face models' memory is handed to the warper, the largest model; they load
    // again from the cache for the next face.
    if (device === 'wasm') await releaseWhere((key) => key === 'appearance:wasm' || key === 'motion:wasm');
    return source;
}

async function openOn(device: Device, request: WorkerRequest): Promise<Uint8ClampedArray<ArrayBuffer>> {
    const { feature, keypoints } = await readFace(request, device);
    const eyeInput = new Float32Array(66);
    eyeInput.set(keypoints);
    eyeInput.set([request.sourceRatio, request.sourceRatio, request.targetRatio], 63);
    const eyeShift = data(
        (await run1('stitchingEye', device, { input: new ort.Tensor('float32', eyeInput, [1, 66]) })).output,
    );
    const driving = keypoints.map((value, index) => value + eyeShift[index]);

    // The stitching model keeps the face's edge where it was, so the square pastes back without a seam.
    const stitchInput = new Float32Array(126);
    stitchInput.set(keypoints);
    stitchInput.set(driving, 63);
    const stitch = data(
        (await run1('stitching', device, { input: new ort.Tensor('float32', stitchInput, [1, 126]) })).output,
    );
    for (let index = 0; index < 63; index++)
        driving[index] += stitch[index] + (index % 3 < 2 ? stitch[63 + (index % 3)] : 0);

    const out = await run1('warper', device, {
        feature_3d: feature,
        kp_driving: new ort.Tensor('float32', driving, [1, 21, 3]),
        kp_source: new ort.Tensor('float32', keypoints, [1, 21, 3]),
    });
    const planes = data(out.out);
    if (!usablePrediction(request.input, planes, INPUT_SIDE, OUTPUT_SIDE, request.eyes)) {
        throw new UnusablePrediction();
    }
    const plane = OUTPUT_SIDE * OUTPUT_SIDE;
    const pixels = new Uint8ClampedArray(new ArrayBuffer(plane * 4));
    for (let at = 0; at < plane; at++) {
        pixels[at * 4] = planes[at] * 255;
        pixels[at * 4 + 1] = planes[plane + at] * 255;
        pixels[at * 4 + 2] = planes[2 * plane + at] * 255;
        pixels[at * 4 + 3] = 255;
    }
    return pixels;
}

class UnusablePrediction extends Error {}

const GPU_FAILED = 'The graphics card could not do it, so the processor does the work. It is slower.';
const NO_WEBGPU = 'WebGPU is not available in this browser, so the processor does the work. It is slower.';

// Once the graphics card fails, later runs go straight to the processor: trying it again would fail
// the same way and throw away the face already read there.
let gpuFailed = false;

/** WebGPU first; on a GPU failure the processor, which is slower but has the memory. */
async function openAnywhere(
    request: WorkerRequest,
): Promise<{ pixels: Uint8ClampedArray<ArrayBuffer>; device: Device }> {
    const { id } = request;
    if (!gpuFailed && (await hasWebGpu())) {
        post({ type: 'device', id, device: 'webgpu' });
        try {
            return { pixels: await openOn('webgpu', request), device: 'webgpu' };
        } catch {
            gpuFailed = true;
            post({ type: 'device', id, device: 'wasm', note: GPU_FAILED });
            source = null;
            await releaseDevice('webgpu');
        }
    } else {
        post({ type: 'device', id, device: 'wasm', note: gpuFailed ? GPU_FAILED : NO_WEBGPU });
    }
    return { pixels: await openOn('wasm', request), device: 'wasm' };
}

async function run(request: WorkerRequest) {
    try {
        const { pixels, device } = await openAnywhere(request);
        post({ type: 'done', id: request.id, device, pixels: pixels.buffer }, [pixels.buffer]);
    } catch (error) {
        const memory = error instanceof RangeError || /memory|allocat/i.test(String(error));
        post({
            type: 'error',
            id: request.id,
            message: memory
                ? 'Ran out of memory. Close other tabs, then try again.'
                : error instanceof UnusablePrediction
                  ? 'The model returned damaged eye detail. Try using another shot of the same person.'
                  : 'The eyes could not be opened in this browser.',
        });
    }
}

// One request at a time: a second model run would compete for the same GPU memory.
let queue: Promise<void> = Promise.resolve();

self.onmessage = ({ data: request }: MessageEvent<WorkerRequest>) => {
    queue = queue.then(() => run(request));
};
