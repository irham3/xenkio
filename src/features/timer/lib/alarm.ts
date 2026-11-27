'use client';

import { useEffect } from 'react';

let context: AudioContext | null = null;

/** Browsers only allow audio after a user gesture, so call this from click or key handlers. */
export function unlockAudio(): void {
    if (typeof AudioContext === 'undefined') return;
    context ??= new AudioContext();
    if (context.state !== 'running') context.resume().catch(() => undefined);
}

export function playChime(): void {
    // No context means no gesture yet (for example right after a reload).
    if (!context) return;
    unlockAudio();
    const start = context.currentTime;
    for (let beep = 0; beep < 3; beep++) {
        const at = start + beep * 0.45;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.frequency.value = 880;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(at);
        oscillator.stop(at + 0.4);
    }
}

/** Unlocks audio on the first interaction, for timers restored after a reload. */
export function useAudioUnlock(): void {
    useEffect(() => {
        // Touch browsers grant audio on release, not on press.
        const events = ['pointerup', 'keydown'] as const;
        events.forEach((name) => window.addEventListener(name, unlockAudio, { once: true }));
        return () => events.forEach((name) => window.removeEventListener(name, unlockAudio));
    }, []);
}
