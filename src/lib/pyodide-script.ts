// The Python runtime and packages run inside this page, with access to the user's files.
// The loader is checked against its hash and every package is an exact file, so nothing new
// upstream runs here until it is reviewed and pinned.
import { PYODIDE_BASE } from './downloads/python';
import { whenCachingReady } from './service-worker';

const INTEGRITY = 'sha384-b4IZetZNE8bVncsQqlcH4ZZFC58BslGU2LVj47xUtIMOw72axMESbPe8spBylXnd';

export async function addPyodideScript(): Promise<void> {
    // Runtime files Pyodide fetches after this script come from the cache only once the worker controls the page.
    await whenCachingReady();
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = `${PYODIDE_BASE}pyodide.js`;
        script.integrity = INTEGRITY;
        script.crossOrigin = 'anonymous';
        script.onload = () => resolve();
        script.onerror = () => {
            script.remove();
            reject(new Error('The converter did not start. Download it again and retry.'));
        };
        document.body.appendChild(script);
    });
}
