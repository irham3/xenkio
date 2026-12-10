/**
 * Engine files this site serves get an address that changes with their contents: a hash folder under /vendor/
 * (so imports between the files of one engine stay inside it) and a ?v= query for the converter scripts. Saved
 * copies are looked up by address, so after an upgrade new code can never be handed an old engine.
 * next.config.ts fills in the hashes.
 */
const VERSIONS: Record<string, string> = JSON.parse(process.env.NEXT_PUBLIC_ENGINE_VERSIONS ?? '{}');

export function enginePath(path: string, versions = VERSIONS): string {
    const [, folder, rest] = /^(\/vendor\/[^/]+)(.*)$/.exec(path) ?? [];
    const version = versions[folder ?? path];
    if (!version) return path;
    return folder ? `${folder}/${version}${rest}` : `${path}?v=${version}`;
}

/** The part of an engine address that stays the same from one version to the next. */
export const unversioned = (url: string): string =>
    url.replace(/\?v=[0-9a-f]{8}$/, '').replace(/(\/vendor\/[^/]+)\/[0-9a-f]{8}(?=\/)/, '$1');
