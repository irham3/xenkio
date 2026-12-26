import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { folderFiles } from './files';

let base: string;
beforeAll(async () => {
    base = await mkdtemp(join(tmpdir(), 'xenkio-files-'));
    await mkdir(join(base, 'allowed'));
    await mkdir(join(base, 'allowed-not'));
    await writeFile(join(base, 'allowed', 'a.txt'), 'a');
    await writeFile(join(base, 'allowed-not', 'secret.txt'), 'secret');
    await symlink(join(base, 'allowed-not'), join(base, 'allowed', 'link'));
    await symlink(join(base, 'allowed-not', 'new.txt'), join(base, 'allowed', 'dangling.txt'));
});
afterAll(() => rm(base, { recursive: true, force: true }));

test('the MCP server reads and writes only inside its folders', async () => {
    const files = await folderFiles([join(base, 'allowed')]);
    expect(new TextDecoder().decode(await files.read('a.txt'))).toBe('a');
    for (const path of ['../allowed-not/secret.txt', join(base, 'allowed-not/secret.txt'), 'link/secret.txt']) {
        await expect(files.read(path)).rejects.toThrow('outside the folders');
    }
    await expect(files.write('../b.txt', 'b')).rejects.toThrow('outside the folders');
    await expect(files.write('link/b.txt', 'b')).rejects.toThrow('outside the folders');
    await expect(files.write('dangling.txt', 'b')).rejects.toThrow('already exists');
});

test('the MCP server never replaces a file', async () => {
    const files = await folderFiles([join(base, 'allowed')]);
    await expect(files.write('a.txt', 'changed')).rejects.toThrow('already exists');
    expect(await readFile(join(base, 'allowed', 'a.txt'), 'utf8')).toBe('a');
});
