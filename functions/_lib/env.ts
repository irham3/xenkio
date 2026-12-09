/** The slice of the Workers KV API these functions use, so no extra types package is needed. */
export interface KVNamespaceLike {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
    delete(key: string): Promise<void>;
}

export interface Env {
    LINKS: KVNamespaceLike;
    TURNSTILE_SECRET: string;
}

export interface FunctionContext {
    request: Request;
    env: Env;
}

export interface LinkRecord {
    url: string;
    tokenHash: string;
    createdAt: number;
}
