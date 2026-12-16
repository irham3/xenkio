/**
 * Every file the two Python engines load, pinned. micropip gets exact wheel addresses with no dependency
 * lookup, so nothing is resolved from the package index at run time and a download covers the whole engine.
 */
import { enginePath } from '@/lib/engine-path';

export interface PinnedFile {
    url: string;
    bytes: number;
}

export const PYODIDE_VERSION = 'v0.25.0';
export const PYODIDE_INTEGRITY = 'sha384-b4IZetZNE8bVncsQqlcH4ZZFC58BslGU2LVj47xUtIMOw72axMESbPe8spBylXnd';
export const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/`;

const pyodideFile = (name: string, bytes: number): PinnedFile => ({ url: PYODIDE_BASE + name, bytes });
const wheel = (path: string, bytes: number): PinnedFile => ({
    url: `https://files.pythonhosted.org/packages/${path}`,
    bytes,
});

const RUNTIME = [
    pyodideFile('pyodide.js', 16_698),
    pyodideFile('pyodide.asm.js', 1_130_465),
    pyodideFile('pyodide.asm.wasm', 9_002_149),
    pyodideFile('python_stdlib.zip', 2_323_181),
    pyodideFile('pyodide-lock.json', 88_845),
    pyodideFile('micropip-0.5.0-py3-none-any.whl', 144_917),
    pyodideFile('packaging-23.1-py3-none-any.whl', 157_211),
];

interface PackageSet {
    /** Names loadPackage takes: packages built for Pyodide, their own dependencies included. */
    builtins: string[];
    builtinFiles: PinnedFile[];
    /** Wheel addresses micropip installs as they are. */
    wheels: PinnedFile[];
}

const CHARSET = pyodideFile('charset_normalizer-3.3.2-py3-none-any.whl', 170_113);
const CRYPTOGRAPHY = [
    pyodideFile('cryptography-39.0.2-cp311-cp311-emscripten_3_1_46_wasm32.whl', 4_266_058),
    pyodideFile('cffi-1.15.1-cp311-cp311-emscripten_3_1_46_wasm32.whl', 508_942),
    pyodideFile('pycparser-2.21-py2.py3-none-any.whl', 609_963),
    pyodideFile('openssl-1.1.1n.zip', 2_027_749),
    pyodideFile('six-1.16.0-py2.py3-none-any.whl', 38_737),
];
const LXML = pyodideFile('lxml-4.9.3-cp311-cp311-emscripten_3_1_46_wasm32.whl', 6_192_968);
const PILLOW = pyodideFile('Pillow-10.0.0-cp311-cp311-emscripten_3_1_46_wasm32.whl', 2_996_345);
const SOUP = [
    pyodideFile('beautifulsoup4-4.12.2-py3-none-any.whl', 275_836),
    pyodideFile('soupsieve-2.4.1-py3-none-any.whl', 142_842),
];

const TYPING_EXTENSIONS = wheel(
    '49/d3/b8441a820a491ddfc024b0b0cf0393375b75ea13866d9c66727e54c2fc80/typing_extensions-4.16.0-py3-none-any.whl',
    45_571,
);
const PDFMINER = wheel(
    '20/8b/28c4eaec9d6b036a52cb44720408f26b1a143ca9bce76cc19e8f5de00ab4/pdfminer_six-20260107-py3-none-any.whl',
    6_592_252,
);
const PYTHON_DOCX = wheel(
    'd0/00/1e03a4989fa5795da308cd774f05b704ace555a70f9bf9d3be057b680bcf/python_docx-1.2.0-py3-none-any.whl',
    252_987,
);

export const PDF_TO_WORD_PACKAGES: PackageSet = {
    builtins: ['micropip', 'charset-normalizer', 'cryptography', 'Pillow', 'lxml'],
    builtinFiles: [CHARSET, ...CRYPTOGRAPHY, PILLOW, LXML],
    wheels: [
        TYPING_EXTENSIONS,
        PDFMINER,
        PYTHON_DOCX,
        wheel(
            '9d/b5/36b52010264f40f35fcd469f62586c0d88753c16682f2e156c42347f884b/pypdf-7.2.0-py3-none-any.whl',
            428_449,
        ),
        wheel(
            '25/27/0b40cb094fe566445fef76ff5c458b63031baf17c246b40b116d472ce2ac/pdfplumber-0.11.11-py3-none-any.whl',
            60_456,
        ),
    ],
};

/** Enough for the small readers: one or two libraries per format. */
export const DOCUMENT_PACKAGES: PackageSet = {
    builtins: ['micropip', 'charset-normalizer', 'cryptography', 'Pillow', 'lxml', 'beautifulsoup4'],
    builtinFiles: [CHARSET, ...CRYPTOGRAPHY, PILLOW, LXML, ...SOUP],
    wheels: [
        TYPING_EXTENSIONS,
        PDFMINER,
        PYTHON_DOCX,
        wheel(
            'c0/da/977ded879c29cbd04de313843e76868e6e13408a94ed6b987245dc7c8506/openpyxl-3.1.5-py2.py3-none-any.whl',
            250_910,
        ),
        wheel(
            'c1/8b/5fe2cc11fee489817272089c4203e679c63b570a5aaeb18d852ae3cbba6a/et_xmlfile-2.0.0-py3-none-any.whl',
            18_059,
        ),
        wheel(
            'd9/4f/00be2196329ebbff56ce564aa94efb0fbc828d00de250b1980de1a34ab49/python_pptx-1.0.2-py3-none-any.whl',
            472_788,
        ),
        wheel(
            'a4/f4/42d98147a0e3e2ae905a1c51bd6fcac1e551e4223b35fbf5d9769f59ffb6/xlsxwriter-3.3.4-py3-none-any.whl',
            192_178,
        ),
        wheel(
            '41/32/896d0597748a55913033a3a52de9a9449d0d479a1ac733a1e0178a537170/striprtf-0.0.35-py3-none-any.whl',
            8_448,
        ),
    ],
};

/** What MarkItDown needs on top of the light set. */
export const MARKITDOWN_PACKAGES: PackageSet = {
    builtins: ['numpy', 'pandas', 'xlrd', 'requests', 'click', 'six'],
    builtinFiles: [
        pyodideFile('numpy-1.26.1-cp311-cp311-emscripten_3_1_46_wasm32.whl', 12_492_842),
        pyodideFile('pandas-1.5.3-cp311-cp311-emscripten_3_1_46_wasm32.whl', 21_546_380),
        pyodideFile('python_dateutil-2.8.2-py2.py3-none-any.whl', 462_271),
        pyodideFile('pytz-2023.3-py2.py3-none-any.whl', 1_074_345),
        pyodideFile('xlrd-2.0.1-py2.py3-none-any.whl', 385_612),
        pyodideFile('requests-2.31.0-py3-none-any.whl', 198_551),
        pyodideFile('urllib3-2.1.0-py3-none-any.whl', 387_058),
        pyodideFile('idna-3.4-py3-none-any.whl', 284_165),
        pyodideFile('certifi-2023.7.22-py3-none-any.whl', 291_603),
        pyodideFile('click-8.1.7-py3-none-any.whl', 356_349),
    ],
    wheels: [
        wheel(
            '07/6c/aa3f2f849e01cb6a001cd8554a88d4c77c5c1a31c95bdf1cf9301e6d9ef4/defusedxml-0.7.1-py2.py3-none-any.whl',
            25_604,
        ),
        wheel(
            'd5/e1/3714a2f371985215c219c2a70953d38e3eed81ef165aed061d21de0e998b/cobble-0.1.4-py3-none-any.whl',
            3_984,
        ),
        wheel(
            'af/2a/47d72b27689f3c7cd1d270dd1d4699df2fe3b78b2f293b6b08f565548a45/mammoth-1.13.0-py2.py3-none-any.whl',
            55_228,
        ),
        wheel(
            'df/37/9905803c2df99e10c69df1b0ecaad16a559d51cec20e2929006975d1bedc/markdownify-1.2.4-py3-none-any.whl',
            15_852,
        ),
        wheel(
            '93/eb/24d94db0530029649b266ec3ca8221c07f2754f56046181f13237d2518f5/magika-1.0.3-py3-none-any.whl',
            2_969_548,
        ),
        wheel(
            'b3/ce/027c1e647909447fa29a5d3eb87d5e98013d49dc0b568602b129a9d06751/markitdown-0.1.9-py3-none-any.whl',
            90_071,
        ),
    ],
};

/** The interpreter and standard library, for running the user's own code. Libraries load when it imports them. */
export const RUNNER_FILES: PinnedFile[] = RUNTIME.filter((file) => !/micropip|packaging/.test(file.url));

/** Everything one engine downloads: the Python runtime, its packages and this site's own scripts. */
export const engineFiles = (sets: PackageSet[], scripts: PinnedFile[]): PinnedFile[] => [
    ...RUNTIME,
    ...sets.flatMap((set) => [...set.builtinFiles, ...set.wheels]),
    ...scripts,
];

const script = (path: string, bytes: number): PinnedFile => ({ url: enginePath(path), bytes });
export const PDF_SCRIPTS: PinnedFile[] = [script('/scripts/pdf-to-word/converter.py', 35_943)];
export const DOCUMENT_SCRIPTS: PinnedFile[] = [
    script('/scripts/doc-to-md/converter.py', 11_295),
    script('/scripts/doc-to-md/mocks.py', 4_101),
];
