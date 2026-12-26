// Builds the npm package into packages/xenkio/dist. Everything is bundled, so installing it pulls in nothing else.
import { chmod, copyFile, cp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
import ts from 'typescript';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const dist = join(here, 'dist');

const source = (name) => join(here, 'src', name);

/** The folder of the npm package a bundled module came from. */
const packageOf = (id) => /^(.*[\\/]node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/]+)[\\/]/.exec(id)?.[1];

async function bundle() {
    const build = await rolldown({
        input: { index: source('index.ts'), cli: source('cli.ts') },
        platform: 'node',
        // Large packages that only some tools need. People add them when they want those tools.
        external: ['sharp', '@huggingface/transformers'],
        tsconfig: join(root, 'tsconfig.json'),
        onLog(level, log) {
            if (level === 'warn') throw new Error(log.message);
        },
    });
    const { output } = await build.write({
        dir: dist,
        format: 'esm',
        banner: (chunk) => (chunk.name === 'cli' ? '#!/usr/bin/env node' : ''),
        chunkFileNames: '[name].js',
        minify: { compress: true, mangle: false, codegen: false },
    });
    await build.close();
    await chmod(join(dist, 'cli.js'), 0o755);
    return new Set(output.flatMap((chunk) => (chunk.type === 'chunk' ? chunk.moduleIds.map(packageOf) : [])));
}

/** The public types only mention each other, so the declarations of the two files are joined as they are. */
async function writeTypes() {
    const parts = await Promise.all(
        ['pdf.ts', 'data.ts', 'documents.ts', 'images.ts', 'speech.ts', 'names.ts'].map(async (name) => {
            const { outputText, diagnostics } = ts.transpileDeclaration(await readFile(source(name), 'utf8'), {
                fileName: name,
                reportDiagnostics: true,
                compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, strict: true },
            });
            if (diagnostics?.length) throw new Error(ts.flattenDiagnosticMessageText(diagnostics[0].messageText, '\n'));
            if (/^import /m.test(outputText)) throw new Error(`${name} exposes a type from another file.`);
            return outputText;
        }),
    );
    await writeFile(join(dist, 'index.d.ts'), parts.join('\n'));
}

/** Bundled code keeps its licence text, which most of these licences ask for. */
async function writeLicences(folders) {
    const notices = new Set();
    for (const folder of [...folders].filter(Boolean).sort()) {
        const { name, version, license } = JSON.parse(await readFile(join(folder, 'package.json'), 'utf8'));
        const file = (await readdir(folder)).find((entry) => /^licen[sc]e/i.test(entry));
        const text = file ? (await readFile(join(folder, file), 'utf8')).trim() : 'No licence file in the package.';
        notices.add(`${name} ${version} (${license})\n\n${text}`);
    }
    await writeFile(join(dist, 'THIRD_PARTY_LICENSES.txt'), `${[...notices].join(`\n\n${'-'.repeat(72)}\n\n`)}\n`);
    return notices.size;
}

await rm(dist, { recursive: true, force: true });
const folders = await bundle();
const [licences] = await Promise.all([
    writeLicences(folders),
    writeTypes(),
    copyFile(join(root, 'LICENSE'), join(here, 'LICENSE')),
    // Character maps that Chinese, Japanese and Korean PDFs refer to without holding them.
    cp(join(root, 'node_modules/pdfjs-dist/cmaps'), join(dist, 'cmaps'), { recursive: true }),
]);
console.log(`Built the xenkio package with ${licences} bundled libraries.`);
