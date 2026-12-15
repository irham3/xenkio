import { generateImpulse } from './impulse';
import type { EffectSettings } from './settings';
import { responsePower, wetCalibration } from './spectrum';

/** Longest delay lines the controls can ask for, in seconds. */
const MAX_PRE_DELAY = 0.25;
const MAX_ECHO_TIME = 2.5;
/** How fast a moved slider reaches its new value while playing, in seconds. */
const GLIDE = 0.02;

const fromDb = (db: number) => 10 ** (db / 20);

/** The effect as audio nodes: connect a source to `input` and `output` to the speakers or a render. */
export interface EffectChain {
    input: AudioNode;
    output: AudioNode;
    /** Sets every level, time and filter. `bypass` plays the original sound alone, for comparison. */
    apply: (settings: EffectSettings, bypass: boolean) => void;
    /** Swaps in a new reverb space (after decay or size changed). */
    setSpace: (space: Space) => void;
}

/** A reverb space: its impulse response and the gain that makes 0 dB of reverb as loud as the sound. */
export interface Space {
    buffer: AudioBuffer;
    wetScale: number;
}

/** The reverb space for these settings as a buffer of `context`, calibrated to `soundSpectrum`. */
export function createSpace(context: BaseAudioContext, settings: EffectSettings, soundSpectrum: Float64Array): Space {
    const channels = generateImpulse({ decay: settings.decay, size: settings.size }, context.sampleRate);
    const buffer = context.createBuffer(channels.length, channels[0].length, context.sampleRate);
    channels.forEach((samples, index) => buffer.copyToChannel(samples, index));
    return { buffer, wetScale: wetCalibration(soundSpectrum, responsePower(channels)) };
}

/**
 * Gain the browser's compressor adds on its own ("makeup gain"), in dB: it raises everything so a full-scale
 * signal comes out at full scale. With no knee that is 0.6 × the gain reduction at 0 dBFS.
 */
const autoMakeupDb = (threshold: number, ratio: number) => -0.6 * threshold * (1 - 1 / ratio);

/**
 * The studio microphone stage of the recitation script: rumble off, less boom at 300 Hz, clearer words at 3.5 kHz,
 * air above 8 kHz and light compression. Its thresholds were set for a voice at -16.8 LUFS, so the sound is brought
 * to that level first (`levelGain`) and back afterwards, which keeps the on and off states equally loud.
 */
function studioVoiceStage(context: BaseAudioContext, levelGain: number): { input: AudioNode; output: AudioNode } {
    const threshold = -20;
    const ratio = 2.2;
    const input = new GainNode(context, { gain: levelGain });
    // The script's 2 dB of makeup, without the browser's own
    const output = new GainNode(context, { gain: fromDb(2 - autoMakeupDb(threshold, ratio)) / levelGain });
    input
        .connect(new BiquadFilterNode(context, { type: 'highpass', frequency: 70, Q: Math.SQRT1_2 }))
        .connect(new BiquadFilterNode(context, { type: 'peaking', frequency: 300, Q: 1, gain: -3 }))
        .connect(new BiquadFilterNode(context, { type: 'peaking', frequency: 3500, Q: 1.1, gain: 2.5 }))
        .connect(new BiquadFilterNode(context, { type: 'highshelf', frequency: 8000, gain: 3.5 }))
        .connect(new DynamicsCompressorNode(context, { threshold, ratio, knee: 0, attack: 0.015, release: 0.2 }))
        .connect(output);
    return { input, output };
}

/**
 * Builds the effect: the (optionally studio-shaped) voice, a reverb (pre-delay, low and high cut, convolution with
 * the space, level in dB against the voice) and an echo whose repeats lose treble. The same graph runs live for the
 * preview and offline for the export, so both sound alike; the export then limits peaks itself.
 * `levelGain` brings the sound to the level the studio stage was tuned at.
 */
export function createChain(
    context: BaseAudioContext,
    settings: EffectSettings,
    space: Space,
    levelGain: number,
): EffectChain {
    const live = context instanceof AudioContext;
    const set = (param: AudioParam, value: number) => {
        if (live) param.setTargetAtTime(value, context.currentTime, GLIDE);
        else param.value = value;
    };

    const input = new GainNode(context);
    const voice = new GainNode(context);
    const plain = new GainNode(context);
    const shaped = new GainNode(context);
    const studio = studioVoiceStage(context, levelGain);
    input.connect(plain).connect(voice);
    input.connect(studio.input);
    studio.output.connect(shaped).connect(voice);

    const output = new GainNode(context);
    const dry = new GainNode(context);
    voice.connect(dry).connect(output);

    const preDelay = new DelayNode(context, { maxDelayTime: MAX_PRE_DELAY });
    const lowCut = new BiquadFilterNode(context, { type: 'highpass', Q: Math.SQRT1_2 });
    const highCut = new BiquadFilterNode(context, { type: 'lowpass', Q: Math.SQRT1_2 });
    const wet = new GainNode(context);
    let current = space;
    let convolver = new ConvolverNode(context, { buffer: space.buffer, disableNormalization: true });
    voice.connect(preDelay).connect(lowCut).connect(highCut).connect(convolver).connect(wet).connect(output);

    const echoDelay = new DelayNode(context, { maxDelayTime: MAX_ECHO_TIME });
    const echoTone = new BiquadFilterNode(context, { type: 'lowpass', Q: Math.SQRT1_2 });
    const feedback = new GainNode(context);
    const echoOut = new GainNode(context);
    voice.connect(echoDelay).connect(echoTone);
    echoTone.connect(feedback).connect(echoDelay);
    echoTone.connect(echoOut).connect(output);

    let last = { settings, bypass: false };
    const apply = (next: EffectSettings, bypass: boolean) => {
        last = { settings: next, bypass };
        const studioOn = next.studioVoice && !bypass;
        set(plain.gain, studioOn ? 0 : 1);
        set(shaped.gain, studioOn ? 1 : 0);
        set(dry.gain, bypass ? 1 : next.dry);
        set(wet.gain, bypass ? 0 : fromDb(next.wetDb) * current.wetScale);
        set(preDelay.delayTime, Math.min(MAX_PRE_DELAY, next.preDelay / 1000));
        set(lowCut.frequency, next.lowCut);
        set(highCut.frequency, next.highCut);
        set(echoDelay.delayTime, Math.min(MAX_ECHO_TIME, next.echoTime / 1000));
        set(echoTone.frequency, next.echoTone);
        set(feedback.gain, next.echoFeedback);
        set(echoOut.gain, bypass || !next.echoOn ? 0 : next.echoLevel);
    };

    const setSpace = (next: Space) => {
        const old = convolver;
        current = next;
        convolver = new ConvolverNode(context, { buffer: next.buffer, disableNormalization: true });
        highCut.connect(convolver).connect(wet);
        highCut.disconnect(old);
        old.disconnect();
        apply(last.settings, last.bypass);
    };

    apply(settings, false);
    return { input, output, apply, setSpace };
}
