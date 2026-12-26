import { readFile, realpath, stat, writeFile } from 'node:fs/promises';
import { buffer } from 'node:stream/consumers';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

/** The path that means standard input on the command line. */
export const STDIN = '-';

const MAX_INPUT_BYTES = 512 * 1024 * 1024;

/** How a tool reaches the disk. The command line and the MCP server allow different things. */
export interface Files {
    read(path: string): Promise<Uint8Array>;
    /** Saves the data and returns the full path. */
    write(path: string, data: Uint8Array | string): Promise<string>;
}

function describeFileError(error: unknown, path: string, existsHint = ''): Error {
    const code = error instanceof Error && 'code' in error ? error.code : undefined;
    if (code === 'ENOENT') return new Error(`"${path}" does not exist.`, { cause: error });
    if (code === 'EEXIST') return new Error(`"${path}" already exists.${existsHint}`, { cause: error });
    if (code === 'EACCES' || code === 'EPERM') return new Error(`No permission to use "${path}".`, { cause: error });
    return error instanceof Error ? error : new Error(String(error));
}

async function readRegularFile(path: string): Promise<Uint8Array> {
    const info = await stat(path);
    // A pipe or device would never end.
    if (!info.isFile()) throw new Error(`"${path}" is not a file.`);
    if (info.size > MAX_INPUT_BYTES) throw new Error(`"${path}" is larger than 512 MB.`);
    return readFile(path);
}

/** Any path the person can use. A file is replaced only with `force`. */
export function localFiles(force: boolean): Files {
    return {
        async read(path) {
            if (path === STDIN) return buffer(process.stdin);
            try {
                return await readRegularFile(path);
            } catch (error) {
                throw describeFileError(error, path);
            }
        },
        async write(path, data) {
            const target = resolve(path);
            try {
                await writeFile(target, data, { flag: force ? 'w' : 'wx' });
            } catch (error) {
                throw describeFileError(error, path, ' Add --force to replace it.');
            }
            return target;
        },
    };
}

function isInside(folder: string, path: string): boolean {
    const steps = relative(folder, path);
    return steps !== '..' && !steps.startsWith(`..${sep}`) && !isAbsolute(steps);
}

/**
 * Only paths inside `folders`, after following links, and never a file that already exists.
 * An assistant can be talked into odd requests by the text it reads, so the limit is here and not in a prompt.
 */
export async function folderFiles(folders: string[]): Promise<Files> {
    const roots = await Promise.all(
        folders.map(async (folder) => {
            const root = await realpath(folder).catch((error: unknown) => {
                throw describeFileError(error, folder);
            });
            if (!(await stat(root)).isDirectory()) throw new Error(`"${folder}" is not a folder.`);
            return root;
        }),
    );
    const allow = (real: string, path: string): string => {
        if (roots.some((root) => isInside(root, real))) return real;
        throw new Error(`"${path}" is outside the folders this server may use: ${roots.join(', ')}`);
    };
    const absolute = (path: string) => resolve(roots[0], path);

    return {
        async read(path) {
            try {
                return await readRegularFile(allow(await realpath(absolute(path)), path));
            } catch (error) {
                throw describeFileError(error, path);
            }
        },
        async write(path, data) {
            const target = absolute(path);
            try {
                const folder = allow(await realpath(dirname(target)), path);
                const real = join(folder, basename(target));
                await writeFile(real, data, { flag: 'wx' });
                return real;
            } catch (error) {
                throw describeFileError(error, path);
            }
        },
    };
}
