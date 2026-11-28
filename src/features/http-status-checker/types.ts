export type CheckState = 'idle' | 'loading' | 'success' | 'error';

/** 'public' sends the URL to a third-party checker; 'browser' only contacts the target. */
export type CheckMethod = 'public' | 'browser';

export interface HttpHeader {
    name: string;
    value: string;
}

export interface RedirectHop {
    from: string;
    to: string | null;
    statusCode: number | null;
    type: string;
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
