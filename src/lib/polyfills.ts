/**
 * Polyfills for older browsers to ensure compatibility with modern libraries.
 * Targets compatibility for Chrome 116 and similar legacy versions.
 */

// 1. Promise.withResolvers (Chrome 119+)
if (typeof (Promise as unknown as Record<string, unknown>).withResolvers === 'undefined') {
    Promise.withResolvers = function <T>() {
        let resolve!: (value: T | PromiseLike<T>) => void;
        let reject!: (reason?: unknown) => void;
        const promise = new Promise<T>((res, rej) => {
            resolve = res;
            reject = rej;
        });
        return { promise, resolve, reject };
    };
}

// 2. ReadableStream async iterator (Chrome 124+)
if (
    typeof ReadableStream !== 'undefined' &&
    !(ReadableStream.prototype as unknown as Record<string | symbol, unknown>)[Symbol.asyncIterator]
) {
    (ReadableStream.prototype as unknown as Record<string | symbol, unknown>)[Symbol.asyncIterator] =
        async function* () {
            const reader = (this as unknown as ReadableStream<unknown>).getReader();
            try {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) return;
                    yield value;
                }
            } finally {
                reader.releaseLock();
            }
        };
}

// 3. Object.groupBy (Chrome 117+)
if (typeof Object.groupBy === 'undefined') {
    Object.groupBy = function <T, K extends PropertyKey>(
        items: Iterable<T>,
        callbackfn: (item: T, index: number) => K,
    ): Record<K, T[]> {
        const obj = Object.create(null);
        let i = 0;
        for (const item of items) {
            const key = callbackfn(item, i++);
            if (obj[key]) {
                obj[key].push(item);
            } else {
                obj[key] = [item];
            }
        }
        return obj;
    };
}

// 4. URL.canParse (Chrome 120+)
if (typeof URL.canParse === 'undefined') {
    URL.canParse = function (url: string | URL, base?: string | URL): boolean {
        try {
            new URL(url, base);
            return true;
        } catch {
            return false;
        }
    };
}

// 5. Array.prototype.toSorted (Chrome 110+) - Just in case
if (!Array.prototype.toSorted) {
    Object.defineProperty(Array.prototype, 'toSorted', {
        configurable: true,
        writable: true,
        value: function <T>(this: T[], compareFn?: (a: T, b: T) => number) {
            return [...this].sort(compareFn);
        },
    });
}

// 6. Array.prototype.toReversed (Chrome 110+) - Just in case
if (!Array.prototype.toReversed) {
    Object.defineProperty(Array.prototype, 'toReversed', {
        configurable: true,
        writable: true,
        value: function <T>(this: T[]) {
            return [...this].reverse();
        },
    });
}

// 7. Array.prototype.with (Chrome 110+) - Just in case
if (!Array.prototype.with) {
    Object.defineProperty(Array.prototype, 'with', {
        configurable: true,
        writable: true,
        value: function <T>(this: T[], index: number, value: T) {
            if (index < 0) index += this.length;
            if (index < 0 || index >= this.length) throw new RangeError('Invalid index');
            const result = [...this];
            result[index] = value;
            return result;
        },
    });
}

// Add other polyfills here if needed
