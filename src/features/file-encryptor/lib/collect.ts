/** Turns what was picked or dropped into files with their path inside the chosen folder. */
export interface Picked {
    file: File;
    /** "photos/2026/a.jpg" inside a folder, otherwise just the file name. */
    path: string;
}

export const fromInput = (files: Iterable<File>): Picked[] =>
    Array.from(files, (file) => ({ file, path: file.webkitRelativePath || file.name }));

async function walk(entry: FileSystemEntry): Promise<Picked[]> {
    if (entry.isFile) {
        const file = await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject));
        return [{ file, path: entry.fullPath.replace(/^\//, '') }];
    }
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    const found: Picked[] = [];
    // A folder is handed over in batches; an empty one marks the end.
    for (;;) {
        const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
        if (!batch.length) return found;
        for (const child of batch) found.push(...(await walk(child)));
    }
}

/** Must be called straight from the drop event: the browser empties the list afterwards. */
export function fromDrop(files: File[], data: DataTransfer | null): Promise<Picked[]> {
    const entries = Array.from(data?.items ?? [], (item) => item.webkitGetAsEntry?.()).filter(
        (entry): entry is FileSystemEntry => Boolean(entry),
    );
    if (!entries.some((entry) => entry.isDirectory)) return Promise.resolve(fromInput(files));
    return Promise.all(entries.map(walk)).then((lists) => lists.flat());
}
