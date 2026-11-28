export type ShortenStatus = 'idle' | 'loading' | 'success' | 'error';

export interface ShortenedLink {
    id: string;
    originalUrl: string;
    shortUrl: string;
    createdAt: number;
}

export interface LinkShortenerState {
    url: string;
    alias: string;
    status: ShortenStatus;
    error: string | null;
    result: string | null;
    history: ShortenedLink[];
    historyLoaded: boolean;
}
