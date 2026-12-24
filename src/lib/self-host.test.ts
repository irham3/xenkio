import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The Docker image serves the site with nginx, which cannot read Cloudflare's files.
const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const nginx = read('docker/nginx.conf').replaceAll('"', '');

const rules = new Map<string, Map<string, string>>();
let route = '';
for (const line of read('public/_headers').split('\n')) {
    if (line.startsWith('/')) {
        route = line.trim();
        rules.set(route, new Map());
        continue;
    }
    const header = /^ +([A-Z][\w-]+): (.+)$/.exec(line);
    if (header) rules.get(route)?.set(header[1], header[2]);
}

/** What an nginx `map $uri $name` block returns for a path. */
function mapped(name: string, uri: string): string | undefined {
    const block = nginx.split(`map $uri $${name} {`)[1]?.split('\n}')[0] ?? '';
    const entries = [...block.matchAll(/^\s*(\S+)\s+(.*);$/gm)];
    const match =
        entries.find(([, key]) => key === uri) ??
        entries.find(([, key]) => key.startsWith('~') && new RegExp(key.slice(1)).test(uri)) ??
        entries.find(([, key]) => key === 'default');
    return match?.[2];
}

describe('docker/nginx.conf', () => {
    it.each([
        ['Cross-Origin-Embedder-Policy', 'coep'],
        ['Cross-Origin-Opener-Policy', 'coop'],
        ['Cache-Control', 'cache_control'],
    ])('sends the same %s as public/_headers', (header, variable) => {
        const routes = [...rules].filter(([path, headers]) => path !== '/favicon.ico' && headers.has(header));
        expect(routes.length).toBeGreaterThan(0);
        for (const [path, headers] of routes)
            expect(mapped(variable, path.replace('*', '')), path).toBe(headers.get(header));
    });

    it('sends the same site-wide headers, except the HTTPS-only rule', () => {
        for (const [header, value] of rules.get('/*') ?? [])
            if (header !== 'Strict-Transport-Security')
                expect(nginx).toContain(`add_header ${header} ${value} always;`);
    });

    it('has every redirect in public/_redirects', () => {
        const compact = nginx.replaceAll(/ +/g, ' ');
        for (const line of read('public/_redirects').split('\n').filter(Boolean)) {
            const [from, to, status] = line.split(/\s+/);
            expect(compact).toContain(`location = ${from} { return ${status} ${to}; }`);
        }
    });
});
