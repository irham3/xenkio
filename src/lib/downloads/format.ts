/** Download sizes in the units browsers show: 1 MB is a million bytes. */
export function formatDownloadSize(bytes: number): string {
    if (bytes < 1_000_000) return `${Math.max(1, Math.round(bytes / 1000))} KB`;
    const megabytes = bytes / 1_000_000;
    if (megabytes >= 1000) return `${(megabytes / 1000).toFixed(1)} GB`;
    return `${megabytes < 10 ? megabytes.toFixed(1) : Math.round(megabytes)} MB`;
}

/** Where on-demand downloads come from, shown wherever one is offered. */
export const DOWNLOAD_SOURCES_NOTE =
    'Downloads come from this site or a public host (Hugging Face, jsDelivr, unpkg, PyPI, GitHub or TensorFlow Hub), which sees your IP address. Your files are processed on this device and are not uploaded.';
