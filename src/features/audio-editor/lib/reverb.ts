/** The Reverb & Echo tool's engine as an editor effect: the same spaces, without its studio voice shaping. */
import { renderEffect } from '@/features/reverb-echo/lib/render';
import { presetSettings, type PresetId } from '@/features/reverb-echo/lib/settings';
import { soundSpectrum } from '@/features/reverb-echo/lib/spectrum';
import { integratedLoudness } from './loudness';
import { applyGain, type Pcm } from './pcm';

/**
 * The result is stereo and longer by the time the reverb takes to fade. Peaks are held under -1.5 dB, and it is
 * no louder than the input, so a clip already set to a loudness target stays there.
 */
export async function addReverb(pcm: Pcm, preset: PresetId, signal: AbortSignal): Promise<Pcm> {
    const wet = await renderEffect(
        pcm,
        { ...presetSettings(preset), studioVoice: false },
        { keepTail: true, levelGain: 1, spectrum: soundSpectrum(pcm.channels), evenLoudness: false },
        signal,
    );
    const before = integratedLoudness(pcm.channels, pcm.sampleRate);
    const after = integratedLoudness(wet.channels, wet.sampleRate);
    return before !== null && after !== null && after > before ? applyGain(wet, before - after, null) : wet;
}
