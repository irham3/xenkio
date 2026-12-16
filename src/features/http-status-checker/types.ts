export type CheckState = 'idle' | 'loading' | 'success' | 'error';

/** 'server' sends the URL to Xenkio's own function; 'browser' only contacts the target. */
export type CheckMethod = 'server' | 'browser';

export interface HttpHeader {
    name: string;
    value: string;
}

export interface RedirectHop {
    from: string;
    to: string | null;
    statusCode: number | null;
    duration: number | null;
}

export interface StatusCheckResult {
    url: string;
    finalUrl: string;
    statusCode: number;
    statusText: string;
    statusClass: '1xx' | '2xx' | '3xx' | '4xx' | '5xx';
    contentType: string | null;
    responseTime: number | null;
    headers: HttpHeader[];
    redirects: RedirectHop[];
    warnings: string[];
    checkedVia: CheckMethod;
    headerNote: string | null;
}

export interface HttpStatusCheckerState {
    result: StatusCheckResult | null;
    status: CheckState;
    error: string | null;
}
