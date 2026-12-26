/** Remembers that the invitation was shown, so nobody sees it twice in the same browser. */
export const STAR_INVITE_KEY = 'xenkio-star-invite';

const RESULT_EVENT = 'xenkio:result';

/** Called when a tool has handed over its result: a file saved, or text copied with a button. */
export function announceResult(): void {
    window.dispatchEvent(new Event(RESULT_EVENT));
}

export function onResult(listener: () => void): () => void {
    window.addEventListener(RESULT_EVENT, listener);
    return () => window.removeEventListener(RESULT_EVENT, listener);
}

/** True once per browser. False when storage is blocked, because it could not remember a second time. */
export function claimStarInvite(storage: () => Storage): boolean {
    try {
        const store = storage();
        if (store.getItem(STAR_INVITE_KEY) !== null) return false;
        store.setItem(STAR_INVITE_KEY, 'shown');
        return true;
    } catch {
        return false;
    }
}
