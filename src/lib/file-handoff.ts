import { track } from './analytics';

/**
 * Carries a file from the homepage into the tool opened next. It lives in this
 * module's memory only, so a reload or a direct visit starts empty.
 */
let pending: { file: File; path: string } | null = null;

export function handOff(file: File, path: string): void {
    pending = { file, path };
    track('file_handed_off', { to_tool: path.replace('/tools/', '') });
}

export function peekHandoff(path: string): File | null {
    return pending?.path === path ? pending.file : null;
}

/** Returns the file for this path once. */
export function takeHandoff(path: string): File | null {
    const file = peekHandoff(path);
    if (file) pending = null;
    return file;
}

export function clearHandoff(): void {
    pending = null;
}

/** Whether a file input's `accept` attribute allows this file. */
export function acceptsFile(accept: string, file: { name: string; type: string }): boolean {
    const rules = accept
        .split(',')
        .map((rule) => rule.trim().toLowerCase())
        .filter(Boolean);
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    return (
        rules.length === 0 ||
        rules.some((rule) => {
            if (rule.startsWith('.')) return name.endsWith(rule);
            if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
            return type === rule;
        })
    );
}
