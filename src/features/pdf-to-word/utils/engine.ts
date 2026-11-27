import type { PyodideInterface } from '../types';

const PYODIDE_SCRIPT = 'https://cdn.jsdelivr.net/pyodide/v0.25.0/full/pyodide.js';

let enginePromise: Promise<PyodideInterface> | null = null;

type PyodideLoader = () => Promise<PyodideInterface>;

function isPyodideLoader(value: unknown): value is PyodideLoader {
    return typeof value === 'function';
}

async function getPyodideLoader(): Promise<PyodideLoader> {
    if (!isPyodideLoader(Reflect.get(window, 'loadPyodide'))) {
        await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = PYODIDE_SCRIPT;
            script.onload = () => resolve();
            script.onerror = () => {
                script.remove();
                reject(new Error('Could not download the converter. Check your connection and try again.'));
            };
            document.body.appendChild(script);
        });
    }
    const loader: unknown = Reflect.get(window, 'loadPyodide');
    if (!isPyodideLoader(loader)) throw new Error('The Python runtime did not start.');
    return loader;
}

async function createEngine(): Promise<PyodideInterface> {
    const loadPyodide = await getPyodideLoader();
    const pyodide = await loadPyodide();

    await pyodide.loadPackage('micropip');
    const micropip = pyodide.pyimport('micropip');
    await micropip.install(['pdfminer.six==20260107', 'Pillow', 'python-docx', 'pypdf']);
    // pdfplumber also depends on pypdfium2, which has no WebAssembly wheel and is not needed here.
    await micropip.install.callKwargs(['pdfplumber==0.11.11'], { deps: false });

    const response = await fetch('/scripts/pdf-to-word/converter.py');
    if (!response.ok) throw new Error(`Could not load the converter script (${response.status}).`);
    pyodide.runPython(await response.text());

    return pyodide;
}

/** One shared engine per page load; a failed load can be retried. */
export function loadEngine(): Promise<PyodideInterface> {
    enginePromise ??= createEngine().catch((err: unknown) => {
        enginePromise = null;
        throw err;
    });
    return enginePromise;
}
