// Runs notebook cells with Pyodide off the main thread. Stopping a cell means ending this worker.
/* global importScripts, loadPyodide */

// Output past this is dropped, so a print loop cannot fill the page.
const OUTPUT_LIMIT = 200_000;
const DISPLAY_LIMIT = 100;

// Python can reach any global through the `js` module. These would let a notebook's code rewrite this
// site's saved files or data, or start a fresh worker that still has them.
const BLOCKED = ['caches', 'indexedDB', 'Worker', 'SharedWorker', 'BroadcastChannel'];

const BOOTSTRAP = `
import base64, io, json, sys, warnings

# plt.show() has no window here; open figures are drawn after the cell instead.
warnings.filterwarnings("ignore", message=".*non-GUI backend.*")

_REPRS = (
    ("text/html", "_repr_html_"),
    ("image/svg+xml", "_repr_svg_"),
    ("image/png", "_repr_png_"),
    ("text/markdown", "_repr_markdown_"),
)

def _bundle(value):
    data = {"text/plain": repr(value)}
    if not isinstance(value, type):
        for mime, name in _REPRS:
            method = getattr(value, name, None)
            result = method() if callable(method) else None
            if result is not None:
                data[mime] = base64.b64encode(result).decode() if isinstance(result, bytes) else result
    return json.dumps(data)

def _figures():
    pyplot = sys.modules.get("matplotlib.pyplot")
    if pyplot is None:
        return "[]"
    images = []
    for number in pyplot.get_fignums():
        buffer = io.BytesIO()
        pyplot.figure(number).savefig(buffer, format="png", bbox_inches="tight")
        images.append(base64.b64encode(buffer.getvalue()).decode())
    pyplot.close("all")
    return json.dumps(images)
`;

let python;
let helpers;
let current;

function send(output) {
    self.postMessage({ id: current.id, output });
}

function write(name, text) {
    if (current.written >= OUTPUT_LIMIT) return;
    current.written += text.length;
    const cut = current.written >= OUTPUT_LIMIT;
    send({ output_type: 'stream', name, text: cut ? `${text.slice(0, OUTPUT_LIMIT)}\n[output cut off]\n` : text });
}

function stream(name) {
    const decoder = new TextDecoder();
    return {
        write(bytes) {
            write(name, decoder.decode(bytes, { stream: true }));
            return bytes.length;
        },
        isatty: false,
    };
}

function display(value) {
    if (++current.displayed > DISPLAY_LIMIT) return;
    send({ output_type: 'display_data', data: JSON.parse(helpers.get('_bundle')(value)), metadata: {} });
}

async function start({ base, integrity }) {
    const response = await fetch(`${base}pyodide.js`, { integrity });
    const url = URL.createObjectURL(new Blob([await response.text()], { type: 'text/javascript' }));
    importScripts(url);
    URL.revokeObjectURL(url);

    const pyodide = await loadPyodide({ indexURL: base, env: { MPLBACKEND: 'AGG', HOME: '/home/pyodide' } });
    pyodide.setStdout(stream('stdout'));
    pyodide.setStderr(stream('stderr'));
    helpers = pyodide.toPy({});
    pyodide.runPython(BOOTSTRAP, { globals: helpers });
    pyodide.globals.set('display', display);

    for (const name of BLOCKED) {
        for (let target = self; target; target = Object.getPrototypeOf(target)) {
            if (Object.hasOwn(target, name)) delete target[name];
        }
    }
    delete Object.getPrototypeOf(self.navigator).storage;
    delete Object.getPrototypeOf(self.navigator).storageBuckets;
    return pyodide;
}

function pythonError(error) {
    const text = String(error?.message ?? error);
    // Frames from Pyodide's own runner say nothing about the user's code.
    const lines = text.trimEnd().split('\n');
    const first = lines.findIndex((line) => line.includes('File "<exec>"'));
    const traceback = first > 0 ? [lines[0], ...lines.slice(first)] : lines;
    const [ename, ...rest] = lines[lines.length - 1].split(': ');
    return { output_type: 'error', ename, evalue: rest.join(': '), traceback };
}

self.onmessage = async ({ data: { id, code, count, engine } }) => {
    current = { id, written: 0, displayed: 0 };
    let ok = true;
    try {
        if (!python) {
            self.postMessage({ id, status: 'Starting Python' });
            python = await start(engine);
        }
        self.postMessage({ id, status: 'Loading libraries' });
        await python.loadPackagesFromImports(code, {
            messageCallback: () => {},
            errorCallback: (message) => write('stderr', `${message}\n`),
        });
        self.postMessage({ id, status: 'Running' });
        const value = await python.runPythonAsync(code);
        if (value !== undefined) {
            const data = JSON.parse(helpers.get('_bundle')(value));
            send({ output_type: 'execute_result', execution_count: count, data, metadata: {} });
            value?.destroy?.();
        }
    } catch (error) {
        ok = false;
        send(pythonError(error));
    }
    try {
        for (const png of python ? JSON.parse(helpers.get('_figures')()) : []) {
            send({ output_type: 'display_data', data: { 'image/png': png }, metadata: {} });
        }
    } catch (error) {
        ok = false;
        send(pythonError(error));
    }
    self.postMessage({ id, done: true, ok });
};
