import { addPyodideScript } from '../../../lib/pyodide-script';
import type { LoadingStrategy, PyodideInterface } from '../types';
import { fileExtension, unsupportedReason } from './formats';

// PyPI dependencies of the packages below, installed first so their versions are fixed too.
const DEPENDENCIES = [
    'typing-extensions==4.16.0',
    'cobble==0.1.4',
    'XlsxWriter==3.3.4',
    'et-xmlfile==2.0.0',
    'defusedxml==0.7.1',
];
const PDFMINER = 'pdfminer.six==20260107';
const DOCX = 'python-docx==1.2.0';
const XLSX = 'openpyxl==3.1.5';
const PPTX = 'python-pptx==1.0.2';
const RTF = 'striprtf==0.0.35';

/**
 * Mapping of file extensions to the pip packages they require.
 * Extensions not listed here use only Python built-in modules.
 */
const EXTENSION_DEPS: Record<string, string> = {
    pdf: PDFMINER,
    docx: DOCX,
    xlsx: XLSX,
    pptx: PPTX,
    html: 'beautifulsoup4',
    htm: 'beautifulsoup4',
    rtf: RTF,
};

/** All format libraries needed for the preload strategy. Names without a version ship with Pyodide. */
const PRELOAD_PACKAGES = [PDFMINER, DOCX, PPTX, XLSX, 'pandas', 'xlrd', 'mammoth==1.13.0', 'beautifulsoup4', RTF];

let enginePromise: Promise<PyodideInterface> | null = null;
let preloadPromise: Promise<void> | null = null;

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
    await micropip.install(DEPENDENCIES);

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
        await micropip.install(['markdownify==1.2.4', 'magika==1.0.3']);
        await micropip.install('markitdown==0.1.9');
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

const CHUNK_BYTES = 32 * 1024 * 1024;
let nextJob = 0;

/** Copies the file into the Python file system one slice at a time, so a big file is never held twice. */
async function writeToFs(pyodide: PyodideInterface, path: string, file: File): Promise<void> {
    const stream = pyodide.FS.open(path, 'w');
    try {
        for (let start = 0; start < file.size; start += CHUNK_BYTES) {
            const chunk = new Uint8Array(await file.slice(start, start + CHUNK_BYTES).arrayBuffer());
            pyodide.FS.write(stream, chunk, 0, chunk.length);
        }
    } finally {
        pyodide.FS.close(stream);
    }
}

export async function convertDocument(file: File, strategy: LoadingStrategy): Promise<string> {
    const { pyodide, mode } = await prepareEngine(strategy);
    const reason = unsupportedReason(file.name, mode);
    if (reason) throw new Error(reason);

    const ext = fileExtension(file.name);
    const fsPath = `/tmp/${nextJob++}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    let markdown: unknown;

    try {
        if (mode === 'lazy' && EXTENSION_DEPS[ext]) {
            await pyodide.pyimport('micropip').install(EXTENSION_DEPS[ext]);
        }
        await writeToFs(pyodide, fsPath, file);
        // Python blocks the main thread: let the "converting" state paint first.
        await new Promise((resolve) => setTimeout(resolve, 50));
        // Set after the wait: another conversion may have run in between, and the globals are shared.
        pyodide.globals.set('input_path', fsPath);
        pyodide.globals.set('input_ext', ext);
        markdown = pyodide.runPython(
            mode === 'preload' ? 'convert_preload(input_path)' : 'convert_lazy(input_path, input_ext)',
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
                : 'No text was found in this document.',
        );
    }
    return markdown;
}
