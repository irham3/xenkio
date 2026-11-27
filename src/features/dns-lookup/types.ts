export type DnsRecordType = 'A' | 'AAAA' | 'MX' | 'TXT' | 'CNAME' | 'NS' | 'SOA' | 'PTR';

export interface DnsRecord {
    name: string;
    type: number;
    TTL: number;
    data: string;
}

export interface DnsResponse {
    Status: number;
    Answer: DnsRecord[];
    Comment: string;
}

export type DnsStatus = 'idle' | 'loading' | 'success' | 'error';

export interface DnsLookupState {
    records: DnsRecord[];
    status: DnsStatus;
    error: string | null;
    /** Name actually queried, e.g. punycode or the reverse-lookup name. */
    queriedName: string;
    recordType: DnsRecordType;
}
