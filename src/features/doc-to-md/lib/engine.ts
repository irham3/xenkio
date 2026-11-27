import type { LoadingStrategy, PyodideInterface } from '../types';
import { fileExtension, unsupportedReason } from './formats';

const PYODIDE_SCRIPT = 'https://cdn.jsdelivr.net/pyodide/v0.25.0/full/pyodide.js';

/**
 * Mapping of file extensions to the pip packages they require.
 * Extensions not listed here use only Python built-in modules.
 */
const EXTENSION_DEPS: Record<string, string> = {
    pdf: 'pdfminer.six',
    docx: 'python-docx',
    xlsx: 'openpyxl',
    pptx: 'python-pptx',
    html: 'beautifulsoup4',
    htm: 'beautifulsoup4',
    rtf: 'striprtf',
};

/** All format libraries needed for the preload strategy. */
const PRELOAD_PACKAGES = [
    'pdfminer.six',
    'python-docx',
    'python-pptx',
    'openpyxl',
    'pandas',
    'xlrd',
    'mammoth',
    'beautifulsoup4',
    'striprtf',
];

let enginePromise: Promise<PyodideInterface> | null = null;
let preloadPromise: Promise<void> | null = null;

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

/** Fetch a Python script from /public/scripts/ and return its text. */
async function fetchPythonScript(path: string): Promise<string> {
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error(`Failed to fetch ${path}: ${response.statusText}`);
    }
    return response.text();
}

async function createEngine(): Promise<PyodideInterface> {
    const loadPyodide = await getPyodideLoader();
    const pyodide = await loadPyodide();

    await pyodide.loadPackage('micropip');
    const micropip = pyodide.pyimport('micropip');

    // Fetch & run mock setup (onnxruntime, magika, requests, pdfplumber)
    micropip.add_mock_package('onnxruntime', '1.17.0');
    pyodide.runPython(await fetchPythonScript('/scripts/doc-to-md/mocks.py'));
    // Registers convert_lazy and convert_preload globally
    pyodide.runPython(await fetchPythonScript('/scripts/doc-to-md/converter.py'));

    return pyodide;
}

/** One shared engine per page load; a failed load can be retried. */
function loadEngine(): Promise<PyodideInterface> {
    enginePromise ??= createEngine().catch((err: unknown) => {
        enginePromise = null;
        throw err;
    });
    return enginePromise;
}

function loadMarkItDown(pyodide: PyodideInterface): Promise<void> {
    preloadPromise ??= (async () => {
        const micropip = pyodide.pyimport('micropip');
        await Promise.all(PRELOAD_PACKAGES.map((pkg) => micropip.install(pkg)));
        await micropip.install('markitdown');
        pyodide.runPython('init_preload()');
    })().catch((err: unknown) => {
        preloadPromise = null;
        throw err;
    });
    return preloadPromise;
}

/** Loads what the strategy needs and reports which converter can actually be used. */
export async function prepareEngine(strategy: LoadingStrategy) {
    const pyodide = await loadEngine();
    if (strategy === 'lazy') return { pyodide, mode: strategy, degraded: false };
    try {
        await loadMarkItDown(pyodide);
        return { pyodide, mode: strategy, degraded: false };
    } catch (err) {
        console.error('MarkItDown failed to load:', err);
        const mode: LoadingStrategy = 'lazy';
        return { pyodide, mode, degraded: true };
    }
}

/** Python errors arrive as a full traceback; the last line is the useful part. */
function describeError(err: unknown): string {
    const message = err instanceof Error ? err.message.trim().split('\n').pop() : '';
    return message || 'Failed to convert document.';
}

export async function convertDocument(file: File, strategy: LoadingStrategy): Promise<string> {
    const { pyodide, mode } = await prepareEngine(strategy);
    const reason = unsupportedReason(file.name, mode);
    if (reason) throw new Error(reason);

    const ext = fileExtension(file.name);
    const fsPath = `/tmp/${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    let markdown: unknown;

    try {
        if (mode === 'lazy' && EXTENSION_DEPS[ext]) {
            await pyodide.pyimport('micropip').install(EXTENSION_DEPS[ext]);
        }
        pyodide.FS.writeFile(fsPath, new Uint8Array(await file.arrayBuffer()));
        pyodide.globals.set('input_path', fsPath);
        pyodide.globals.set('input_ext', ext);
        // Python blocks the main thread: let the "converting" state paint first.
        await new Promise((resolve) => setTimeout(resolve, 50));
        markdown = pyodide.runPython(
            mode === 'preload' ? 'convert_preload(input_path)' : 'convert_lazy(input_path, input_ext)'
        );
    } catch (err) {
        console.error('Conversion error:', err);
        throw new Error(describeError(err));
    } finally {
        try {
            pyodide.FS.unlink(fsPath);
        } catch {
            // The file was never written.
        }
    }

    if (typeof markdown !== 'string' || markdown.trim() === '') {
        throw new Error(
            ext === 'pdf'
                ? 'No text found. This PDF is probably scanned: use PDF to Word with OCR instead.'
                : 'No text was found in this document.'
        );
    }
    return markdown;
}
