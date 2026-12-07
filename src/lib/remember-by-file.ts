/**
 * Remembers one finished result per file, so starting a queue again does not redo files that are already done.
 * A result is reused only while its key (the settings it was made with) is unchanged.
 */
export function createFileMemo<R>() {
    const finished = new WeakMap<File, { key: string; result: R }>();
    return {
        run(file: File, key: string, compute: () => Promise<R>): Promise<R> {
            const hit = finished.get(file);
            if (hit?.key === key) return Promise.resolve(hit.result);
            return compute().then((result) => {
                finished.set(file, { key, result });
                return result;
            });
        },
    };
}
