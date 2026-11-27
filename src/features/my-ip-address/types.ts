export interface IpInfo {
    ip: string;
    source: 'ipinfo.io' | 'ipwho.is';
    hostname?: string;
    city?: string;
    region?: string;
    /** ISO 3166-1 alpha-2 code */
    country?: string;
    loc?: string;
    org?: string;
    postal?: string;
    timezone?: string;
}

export type IpStatus = 'idle' | 'loading' | 'success' | 'error';

export interface IpState {
    info: IpInfo | null;
    ipv4: string | null;
    ipv6: string | null;
    status: IpStatus;
    error: string | null;
}
