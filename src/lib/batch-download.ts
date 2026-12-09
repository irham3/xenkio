export interface BatchEntry {
    name: string;
    blob: Blob;
}

/** Makes a name safe as a single ZIP entry: no folders, no "..", no control characters. */
export function safeName(name: string): string {
    const cleaned = name.replace(/[\\/\u0000-\u001f]/g, '_').replace(/^\.+/, '');
    return cleaned || 'file';
}

/** Keeps every name in the list unique by adding " (2)", " (3)" before the extension. */
export function uniqueNames(names: string[]): string[] {
    const seen = new Map<string, number>();
    return names.map((name) => {
        const count = (seen.get(name) ?? 0) + 1;
        seen.set(name, count);
        if (count === 1) return name;
        const dot = name.lastIndexOf('.');
        return dot > 0 ? `${name.slice(0, dot)} (${count})${name.slice(dot)}` : `${name} (${count})`;
    });
}

/** Saves one blob under the given file name. */
export function save(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Saves one file as is, or several as one ZIP. The ZIP library loads only when it is needed. */
export async function downloadAll(entries: BatchEntry[], zipName: string): Promise<void> {
    if (entries.length === 0) return;
    if (entries.length === 1) {
        save(entries[0].blob, safeName(entries[0].name));
        return;
    }
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    const names = uniqueNames(entries.map((entry) => safeName(entry.name)));
    entries.forEach((entry, index) => zip.file(names[index], entry.blob));
    save(await zip.generateAsync({ type: 'blob', compression: 'STORE' }), zipName);
}
