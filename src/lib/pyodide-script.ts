// The Python runtime and packages run inside this page, with access to the user's files.
// The loader is checked against its hash and PyPI releases are exact, so nothing new upstream
// runs here until it is reviewed and pinned.
import { whenCachingReady } from './service-worker';

const SCRIPT = 'https://cdn.jsdelivr.net/pyodide/v0.25.0/full/pyodide.js';
const INTEGRITY = 'sha384-b4IZetZNE8bVncsQqlcH4ZZFC58BslGU2LVj47xUtIMOw72axMESbPe8spBylXnd';

export async function addPyodideScript(): Promise<void> {
    // Runtime files Pyodide fetches after this script are saved for offline use only once the cache is active.
    await whenCachingReady();
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = SCRIPT;
        script.integrity = INTEGRITY;
        script.crossOrigin = 'anonymous';
        script.onload = () => resolve();
        script.onerror = () => {
            script.remove();
            reject(new Error('Could not download the converter. Check your connection and try again.'));
        };
        document.body.appendChild(script);
    });
}
