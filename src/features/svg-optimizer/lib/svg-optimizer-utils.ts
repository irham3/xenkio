export function formatBytes(bytes: number): string {
    if (bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${parseFloat((bytes / 1024 ** i).toFixed(2))} ${units[i]}`;
}

/** "-42.0%" when the file shrank, "+3.1%" when it grew. */
export function formatSizeChange(originalSize: number, resultSize: number): string {
    const percent = originalSize > 0 ? ((resultSize - originalSize) / originalSize) * 100 : 0;
    return `${percent > 0 ? '+' : ''}${percent.toFixed(1)}%`;
}

/** SVGO returns non-SVG markup unchanged, or nothing at all for a truncated tag. */
export function containsSvgElement(markup: string): boolean {
    return /<(?:[\w.-]+:)?svg[\s/>]/.test(markup);
}

/** A data URL is safe for previews: scripts and external references never run inside an image. */
export function toPreviewUrl(svg: string): string | null {
    const namespaced = /<svg\b[^>]*\sxmlns\s*=/.test(svg)
        ? svg
        : svg.replace(/<svg(?=[\s/>])/, '<svg xmlns="http://www.w3.org/2000/svg"');
    try {
        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(namespaced)}`;
    } catch {
        // Lone surrogates cannot be URL encoded.
        return null;
    }
}
