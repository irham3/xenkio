export type ShortenStatus = 'idle' | 'loading' | 'success' | 'error';

export interface ShortenedLink {
    id: string;
    alias: string;
    originalUrl: string;
    shortUrl: string;
    /** Secret that edits or deletes the link. Stays in this browser's storage. */
    manageToken: string;
    createdAt: number;
}

export interface LinkShortenerState {
    url: string;
    alias: string;
    status: ShortenStatus;
    error: string | null;
    result: ShortenedLink | null;
    history: ShortenedLink[];
    historyLoaded: boolean;
    turnstileToken: string | null;
    /** Bumped after every attempt: a Turnstile token works once. */
    turnstileResetKey: number;
}
