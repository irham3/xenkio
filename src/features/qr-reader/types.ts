export interface QrReaderResult {
    data: string;
    timestamp: number;
}

/** What a scanned image gave back. */
export interface QrImageResult {
    data: string;
}
