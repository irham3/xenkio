import { assertDownloaded } from '@/lib/downloads';
import { PDF_TO_WORD_PACKAGES } from '@/lib/downloads/python';
import { addPyodideScript } from '../../../lib/pyodide-script';
import type { PyodideInterface } from '../types';
import { enginePath } from '@/lib/engine-path';

let enginePromise: Promise<PyodideInterface> | null = null;

type PyodideLoader = () => Promise<PyodideInterface>;

function isPyodideLoader(value: unknown): value is PyodideLoader {
    return typeof value === 'function';
}

async function getPyodideLoader(): Promise<PyodideLoader> {
    if (!isPyodideLoader(Reflect.get(window, 'loadPyodide'))) {
        await addPyodideScript();
    }
    const loader: unknown = Reflect.get(window, 'loadPyodide');
    if (!isPyodideLoader(loader)) throw new Error('The Python runtime did not start.');
    return loader;
}

async function createEngine(): Promise<PyodideInterface> {
    await assertDownloaded('python-pdf');
    const loadPyodide = await getPyodideLoader();
    const pyodide = await loadPyodide();

    // Exact files with no dependency lookup. pdfplumber's pypdfium2 has no WebAssembly wheel and is not needed.
    await pyodide.loadPackage(PDF_TO_WORD_PACKAGES.builtins);
    await pyodide.pyimport('micropip').install.callKwargs(
        PDF_TO_WORD_PACKAGES.wheels.map((wheel) => wheel.url),
        { deps: false },
    );

    const response = await fetch(enginePath('/scripts/pdf-to-word/converter.py'));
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
