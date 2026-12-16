import { useCallback, useSyncExternalStore } from 'react';
import { DEFAULT_WHISPER_MODEL, WHISPER_MODEL_STORAGE_KEY, isWhisperModelId, type WhisperModelId } from '../constants';

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};
const read = (): WhisperModelId => {
    const saved = localStorage.getItem(WHISPER_MODEL_STORAGE_KEY);
    return isWhisperModelId(saved) ? saved : DEFAULT_WHISPER_MODEL;
};

/**
 * The Whisper model the user chose, remembered in this browser and shared by every tool that transcribes.
 * Null on the server and until hydration, so no tool starts the wrong model first.
 */
export function useWhisperModel(): [WhisperModelId | null, (next: WhisperModelId) => void] {
    const model = useSyncExternalStore(subscribe, read, () => null);
    const choose = useCallback((next: WhisperModelId) => {
        localStorage.setItem(WHISPER_MODEL_STORAGE_KEY, next);
        listeners.forEach((listener) => listener());
    }, []);
    return [model, choose];
}
