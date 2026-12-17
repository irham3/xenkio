import type { InferenceSession, Tensor } from 'onnxruntime-web';

/** Sizes of the VoxCPM2 graphs, from the model card of the ONNX port. */
const HIDDEN = 2048;
const BASE_LAYERS = 28;
const RESIDUAL_LAYERS = 8;
const KV_HEADS = 2;
const HEAD_DIM = 128;
const FEATURES = 64;
const PATCH = 4;
/** Marks where the speech starts, after the text. */
const AUDIO_START = 101;
const DIFFUSION_STEPS = 10;
const GUIDANCE = 2;
const MAX_PATCHES = 2000;

export const VOX_SAMPLE_RATE = 48_000;

/** Builds the tensors of whichever runtime runs the graphs. */
export interface TensorMaker {
    floats: (data: Float32Array, dims: number[]) => Tensor;
    ints: (data: BigInt64Array, dims: number[]) => Tensor;
}

export interface VoxGraphs {
    textEmbed: InferenceSession;
    baseLm: InferenceSession;
    residualLm: InferenceSession;
    bridge: InferenceSession;
    featEncoder: InferenceSession;
    ditStep: InferenceSession;
    vaeDecoder: InferenceSession;
}

/** The keys and values of every layer of one language model, in layer order. */
type Cache = Tensor[];

/** A small seeded generator, so the same text and seed give the same voice. */
export function seededNoise(seed: number): () => number {
    let state = seed >>> 0;
    const uniform = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
        return (((mixed ^ (mixed >>> 14)) >>> 0) + 1) / 4_294_967_297;
    };
    return () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
}

/** Times from 1 down to 0, bent so the early steps are the coarse ones. */
export function diffusionTimes(steps = DIFFUSION_STEPS): number[] {
    return Array.from({ length: steps + 1 }, (_, index) => {
        const s = 1 - index / steps;
        return 2 * s + Math.cos((Math.PI * s) / 2) - 1;
    });
}

/** Splits tokens made only of Chinese characters into single characters, as the model was trained. */
export function splitChineseTokens(ids: number[], split: ReadonlyMap<number, number[]>): number[] {
    return ids.flatMap((id) => split.get(id) ?? [id]);
}

export class VoxSpeaker {
    private readonly graphs: VoxGraphs;
    private readonly tensors: TensorMaker;

    constructor(graphs: VoxGraphs, tensors: TensorMaker) {
        this.graphs = graphs;
        this.tensors = tensors;
    }

    private floats(data: Float32Array, dims: number[]) {
        return this.tensors.floats(data, dims);
    }

    private emptyCache(layers: number): Cache {
        return Array.from({ length: layers * 2 }, () => this.floats(new Float32Array(0), [1, KV_HEADS, 0, HEAD_DIM]));
    }

    /** Runs a language model over new positions, and returns the hidden states and the longer cache. */
    private async advance(session: InferenceSession, layers: number, embeds: Tensor, cache: Cache) {
        const feeds: Record<string, Tensor> = { inputs_embeds: embeds };
        for (let layer = 0; layer < layers; layer++) {
            feeds[`past_key_values.${layer}.key`] = cache[layer * 2];
            feeds[`past_key_values.${layer}.value`] = cache[layer * 2 + 1];
        }
        const out = await session.run(feeds);
        const next: Cache = [];
        for (let layer = 0; layer < layers; layer++) {
            next.push(out[`present.${layer}.key`], out[`present.${layer}.value`]);
        }
        return { hidden: out.hidden, cache: next };
    }

    /**
     * Makes the speech for the text tokens: one patch of four latent frames at a time, then the waveform.
     * `cancelled` is asked between patches so a stop is quick.
     */
    async speak(
        textIds: number[],
        seed: number,
        cancelled: () => boolean,
        onPatch?: (patches: number, limit: number) => void,
    ): Promise<Float32Array<ArrayBuffer> | null> {
        const { textEmbed, baseLm, residualLm, bridge, featEncoder, ditStep, vaeDecoder } = this.graphs;
        const ids = [...textIds, AUDIO_START];
        const limit = Math.min(6 * textIds.length + 10, MAX_PATCHES);
        const noise = seededNoise(seed);
        const times = diffusionTimes();

        const embedded = await textEmbed.run({
            ids: this.tensors.ints(
                BigInt64Array.from(ids, (id) => BigInt(id)),
                [1, ids.length],
            ),
        });
        const length = ids.length;
        let base = await this.advance(baseLm, BASE_LAYERS, embedded.embeds, this.emptyCache(BASE_LAYERS));
        let bridged = await bridge.run({
            hidden: base.hidden,
            feat_embed: this.floats(new Float32Array(length * HIDDEN), [1, length, HIDDEN]),
            audio_mask: this.floats(new Float32Array(length), [1, length]),
        });
        let residual = await this.advance(
            residualLm,
            RESIDUAL_LAYERS,
            bridged.residual_input,
            this.emptyCache(RESIDUAL_LAYERS),
        );

        const last = (tensor: Tensor, width: number) =>
            tensor.data.slice(tensor.data.length - width, tensor.data.length);
        let lmHidden = last(bridged.lm_hidden, HIDDEN);
        let residualHidden = last(residual.hidden, HIDDEN);
        let stop = last(bridged.stop_logits, 2);
        let previous = new Float32Array(PATCH * FEATURES);
        const latents: Float32Array[] = [];

        for (let patch = 0; patch < limit; patch++) {
            if (cancelled()) return null;
            const x = Float32Array.from({ length: FEATURES * PATCH }, noise);
            const conditioning = {
                lm_hidden: this.floats(lmHidden, [1, HIDDEN]),
                residual_hidden: this.floats(residualHidden, [1, HIDDEN]),
                cond: this.floats(previous, [1, PATCH, FEATURES]),
                cfg_value: this.floats(Float32Array.of(GUIDANCE), []),
            };
            // The first step is skipped: with the guidance used here its velocity is zero.
            for (let step = 1; step < DIFFUSION_STEPS; step++) {
                const { v } = await ditStep.run({
                    ...conditioning,
                    x: this.floats(x, [1, FEATURES, PATCH]),
                    t: this.floats(Float32Array.of(times[step]), [1]),
                });
                const delta = times[step] - times[step + 1];
                for (let i = 0; i < x.length; i++) x[i] -= delta * v.data[i];
            }
            latents.push(Float32Array.from(x));
            onPatch?.(patch + 1, limit);
            if (patch > 2 && stop[1] > stop[0]) break;

            // The patch is stored as frames of features; the diffusion works on features of frames.
            for (let frame = 0; frame < PATCH; frame++) {
                for (let feature = 0; feature < FEATURES; feature++) {
                    previous[frame * FEATURES + feature] = x[feature * PATCH + frame];
                }
            }
            previous = Float32Array.from(previous);
            const encoded = await featEncoder.run({ feats: this.floats(previous, [1, 1, PATCH, FEATURES]) });
            base = await this.advance(baseLm, BASE_LAYERS, encoded.embeds, base.cache);
            bridged = await bridge.run({
                hidden: base.hidden,
                feat_embed: encoded.embeds,
                audio_mask: this.floats(Float32Array.of(1), [1, 1]),
            });
            residual = await this.advance(residualLm, RESIDUAL_LAYERS, bridged.residual_input, residual.cache);
            lmHidden = last(bridged.lm_hidden, HIDDEN);
            residualHidden = last(residual.hidden, HIDDEN);
            stop = last(bridged.stop_logits, 2);
        }

        const frames = latents.length * PATCH;
        const joined = new Float32Array(FEATURES * frames);
        latents.forEach((x, patch) => {
            for (let feature = 0; feature < FEATURES; feature++) {
                for (let frame = 0; frame < PATCH; frame++) {
                    joined[feature * frames + patch * PATCH + frame] = x[feature * PATCH + frame];
                }
            }
        });
        const { audio } = await vaeDecoder.run({ latents: this.floats(joined, [1, FEATURES, frames]) });
        const samples = new Float32Array(audio.data.length);
        samples.set(audio.data);
        return samples;
    }
}
